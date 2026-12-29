import assert from "node:assert/strict";
import test from "node:test";

import { legalActions, legalChoices } from "../engine/moves.ts";
import { Random } from "../engine/rng.ts";
import { Game } from "../engine/rules.ts";
import { cloneGame, sampleGame } from "../engine/sampling.ts";
import type { Offer } from "../engine/types.ts";
import type { Bot } from "./types.ts";
import { applyMove, legalMoves } from "./uct-mcts-moves.ts";
import { createUctMctsBot } from "./uct-mcts.ts";

const offerFromGame = (game: Game): Offer | null => {
  const { pending } = game;
  if (!pending) {
    return null;
  }
  if (pending.kind === "gift") {
    return { kind: "gift", cards: [...pending.cards] };
  }
  return {
    kind: "competition",
    groups: [[...pending.groups[0]], [...pending.groups[1]]],
  };
};

const randomStep = (game: Game, rng: Random): void => {
  const { waiting } = game;
  if (!waiting) {
    return;
  }
  if (waiting.kind === "action") {
    const actions = legalActions(game, waiting.seat);
    const action = actions[rng.randrange(actions.length)];
    if (action) {
      game.applyAction(waiting.seat, action);
    }
    return;
  }
  const choices = legalChoices(game, waiting.seat);
  const choice = choices[rng.randrange(choices.length)] ?? 0;
  game.applyChoice(waiting.seat, choice);
};

const checkMoveSet = (game: Game, seed: number): void => {
  const seat = game.waiting?.seat ?? 0;
  const view = game.view(seat);
  const sampled = sampleGame(view, offerFromGame(game), new Random(seed));
  const moves = legalMoves(sampled);
  assert.ok(moves.length > 0);
  const keys = moves.map((item) => item.key);
  assert.equal(new Set(keys).size, keys.length);
  for (const item of moves) {
    applyMove(cloneGame(sampled), item.move);
  }
};

await test("generated moves stay unique and legal across random engine play", () => {
  for (let seed = 1; seed <= 3; seed += 1) {
    const game = new Game(seed);
    const rng = new Random(seed + 50);
    let steps = 0;
    while (game.winner === null && steps < 60) {
      checkMoveSet(game, seed * 100 + steps);
      randomStep(game, rng);
      steps += 1;
    }
    assert.ok(steps > 0);
  }
});

const playBotStep = async (game: Game, bots: readonly Bot[]): Promise<void> => {
  const { waiting } = game;
  if (!waiting) {
    return;
  }
  const view = game.view(waiting.seat);
  const bot = bots[waiting.seat];
  if (!bot) {
    throw new Error("missing bot");
  }
  if (waiting.kind === "action") {
    game.applyAction(waiting.seat, await bot.chooseAction(view));
    return;
  }
  const offer = offerFromGame(game);
  if (!offer) {
    throw new Error("missing offer");
  }
  game.applyChoice(waiting.seat, await bot.respondOffer(view, offer));
};

const playBotGame = async (game: Game, bots: readonly Bot[], steps: number): Promise<number> => {
  if (game.winner !== null || steps >= 400) {
    return steps;
  }
  await playBotStep(game, bots);
  return await playBotGame(game, bots, steps + 1);
};

const playSeededGame = async (seed: number): Promise<number> => {
  const game = new Game(seed, 4);
  const bots = [createUctMctsBot({ iterations: 4, seed: 11 }), createUctMctsBot({ iterations: 4, seed: 22 })];
  return await playBotGame(game, bots, 0);
};

await test("the bot's chosen actions and offer responses are legal in full games", async () => {
  const first = await playSeededGame(1);
  const second = await playSeededGame(2);
  assert.ok(first > 0 && second > 0);
});

const duplicateGiftGame = (): Game => {
  for (let seed = 1; seed < 50; seed += 1) {
    const game = new Game(seed);
    const seat = game.waiting?.seat ?? 0;
    const hand = game.hands[seat];
    const duplicated = hand.find((card, index) => hand.indexOf(card) !== index);
    if (duplicated === undefined) {
      continue;
    }
    const other = hand.find((card) => card !== duplicated);
    if (other === undefined) {
      continue;
    }
    game.applyAction(seat, { action: "gift", cards: [duplicated, duplicated, other] });
    return game;
  }
  throw new Error("no duplicated gift hand found");
};

await test("bot action choice is deterministic for a given seed", async () => {
  const game = new Game(8);
  const view = game.view(game.waiting?.seat ?? 0);
  const left = createUctMctsBot({ iterations: 25, seed: 7 });
  const right = createUctMctsBot({ iterations: 25, seed: 7 });
  assert.deepStrictEqual(await left.chooseAction(view), await right.chooseAction(view));
});

await test("bot offer response is deterministic and picks first identical card index", async () => {
  const giftGame = duplicateGiftGame();
  const chooser = giftGame.waiting?.seat ?? 1;
  const { pending } = giftGame;
  if (!pending || pending.kind !== "gift") {
    throw new Error("missing gift offer");
  }
  const offer: Offer = { kind: "gift", cards: [...pending.cards] };
  const pendingView = giftGame.view(chooser);
  const left = createUctMctsBot({ iterations: 25, seed: 7 });
  const right = createUctMctsBot({ iterations: 25, seed: 7 });
  const leftChoice = await left.respondOffer(pendingView, offer);
  const rightChoice = await right.respondOffer(pendingView, offer);
  assert.equal(leftChoice, rightChoice);
  assert.equal(offer.cards.indexOf(pending.cards[leftChoice] ?? -1), leftChoice);
});
