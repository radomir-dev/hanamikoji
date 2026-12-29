import assert from "node:assert/strict";
import test from "node:test";

import { legalActions, legalChoices } from "../engine/moves.ts";
import { Random } from "../engine/rng.ts";
import { Game } from "../engine/rules.ts";
import { sampleGame } from "../engine/sampling.ts";
import type { Action, Offer, Seat } from "../engine/types.ts";
import { encode } from "./value-pimc-features.ts";
import { loadValueFixture } from "./value-pimc-fixture.ts";
import type { FeatureEntry, ReplayMove, RolloutEntry } from "./value-pimc-fixture.ts";
import { defaultNetwork, predict } from "./value-pimc-model.ts";
import { candidateValue } from "./value-pimc-rollout.ts";

process.env.VB_BUDGET = "0";
const { bot, chooseAction, chooseOffer } = await import("./value-pimc.ts");

const replayGame = (seed: number, moves: readonly ReplayMove[]): Game => {
  const game = new Game(seed);
  for (const move of moves) {
    if ("action" in move) {
      game.applyAction(move.seat, move.action);
    } else {
      game.applyChoice(move.seat, move.choice);
    }
  }
  return game;
};

const actionKey = (action: Action): string => JSON.stringify(action);

const expectAction = (value: Action | Promise<Action>): Action => {
  if (value instanceof Promise) {
    throw new TypeError("bot action must be synchronous");
  }
  return value;
};

const expectChoice = (value: number | Promise<number>): number => {
  if (value instanceof Promise) {
    throw new TypeError("bot response must be synchronous");
  }
  return value;
};

const pendingOffer = (game: Game): Offer => {
  const { pending } = game;
  if (pending?.kind === "gift") {
    return { kind: "gift", cards: [...pending.cards] };
  }
  return {
    kind: "competition",
    groups: [[...(pending?.groups[0] ?? [])], [...(pending?.groups[1] ?? [])]],
  };
};

const checkAction = (game: Game, seat: Seat): void => {
  const legal = new Set(legalActions(game, seat).map(actionKey));
  const chosen = expectAction(bot.chooseAction(game.view(seat)));
  assert.ok(legal.has(actionKey(chosen)), `illegal action ${actionKey(chosen)}`);
};

const checkChoice = (game: Game, seat: Seat): void => {
  const choices = legalChoices(game, seat);
  const chosen = expectChoice(bot.respondOffer(game.view(seat), pendingOffer(game)));
  assert.ok(choices.includes(chosen), `illegal choice ${String(chosen)}`);
};

const randomFrom = <T>(items: readonly T[], rng: Random): T => {
  const picked = items[rng.randrange(items.length)];
  if (picked === undefined) {
    throw new Error("empty option list");
  }
  return picked;
};

const randomStep = (game: Game, rng: Random, counters: { actions: number; choices: number }): void => {
  const { waiting } = game;
  if (!waiting) {
    return;
  }
  if (waiting.kind === "action") {
    checkAction(game, waiting.seat);
    game.applyAction(waiting.seat, randomFrom(legalActions(game, waiting.seat), rng));
    counters.actions += 1;
    return;
  }
  checkChoice(game, waiting.seat);
  game.applyChoice(waiting.seat, randomFrom(legalChoices(game, waiting.seat), rng));
  counters.choices += 1;
};

await test("bot actions and responses stay legal across random engine games", () => {
  const counters = { actions: 0, choices: 0 };
  for (let seed = 1; seed <= 4; seed += 1) {
    const game = new Game(seed);
    const rng = new Random(seed + 50);
    let steps = 0;
    while (game.winner === null && steps < 600) {
      randomStep(game, rng, counters);
      steps += 1;
    }
    assert.ok(game.winner !== null);
  }
  assert.ok(counters.actions > 0);
  assert.ok(counters.choices > 0);
});

const steppingClock = (): (() => number) => {
  let current = 0;
  return () => {
    const value = current;
    current += 1;
    return value;
  };
};

const zeroBudget = (): { budget: number; now: () => number } => ({ budget: 0, now: () => 0 });

const searchOptions = (seed: number): { budget: number; rng: Random; now: () => number } => ({
  budget: 0.005,
  rng: new Random(seed),
  now: steppingClock(),
});

await test("chooseAction rejects states with no candidates and is deterministic", () => {
  const empty = new Game(3).view(0);
  assert.throws(() => chooseAction({ ...empty, hand: [], actions_available: [] }, zeroBudget()), /no legal actions/u);

  const game = new Game(7);
  const view = game.view(game.waiting?.seat ?? 0);
  const first = chooseAction(view, searchOptions(42));
  const second = chooseAction(view, searchOptions(42));
  assert.deepStrictEqual(first, second);
});

await test("offer responses are deterministic and stay within the offer choices", () => {
  const game = new Game(8);
  const seat = game.waiting?.seat ?? 0;
  const { hand } = game.view(seat);
  game.applyAction(seat, { action: "gift", cards: hand.slice(0, 3) });
  const responder = game.waiting?.seat ?? 0;
  const offer: Offer = pendingOffer(game);
  const first = chooseOffer(game.view(responder), offer, searchOptions(77));
  const second = chooseOffer(game.view(responder), offer, searchOptions(77));
  assert.equal(first, second);
  assert.ok(first >= 0 && first < 3);
});

const checkFeature = (entry: FeatureEntry): void => {
  const game = replayGame(entry.seed, entry.moves);
  const features = encode(game.view(entry.seat));
  assert.equal(features.length, entry.features.length);
  for (const [index, expected] of entry.features.entries()) {
    assert.ok(Math.abs((features[index] ?? 0) - expected) < 1e-6, `feature ${index}`);
  }
  const prediction = predict(features);
  assert.ok(Math.abs(prediction - entry.prediction) < 1e-4, `prediction ${prediction} vs ${entry.prediction}`);
};

await test("features and model predictions match Python on sampled fixture vectors", () => {
  const fixture = loadValueFixture();
  assert.ok(fixture.entries.length >= 50);
  for (const entry of fixture.entries) {
    checkFeature(entry);
  }
});

const checkRollout = (entry: RolloutEntry): void => {
  const game = replayGame(entry.seed, entry.moves);
  const rng = new Random(entry.rngSeed);
  const world = sampleGame(game.view(entry.seat), entry.offer, rng);
  const context = { hero: entry.seat, network: defaultNetwork(), endRound: world.round, rng };
  for (const [index, candidate] of entry.candidates.entries()) {
    const value = candidateValue(world, candidate, entry.choose, context);
    const expected = entry.values[index] ?? 0;
    assert.ok(Math.abs(value - expected) < 1e-4, `rollout ${index}: ${value} vs ${expected}`);
  }
};

await test("rollout candidate values match Python for sampled worlds", () => {
  const fixture = loadValueFixture();
  assert.ok(fixture.rollouts.length > 0);
  for (const entry of fixture.rollouts) {
    checkRollout(entry);
  }
});
