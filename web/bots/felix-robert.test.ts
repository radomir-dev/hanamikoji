import assert from "node:assert/strict";
import test from "node:test";

import { Random } from "../engine/rng.ts";
import { Game } from "../engine/rules.ts";
import type { Action, ActionName, Offer, Pending, PlayerView } from "../engine/types.ts";
import { bot, createBot } from "./felix-robert.ts";
import type { RandomSource } from "./felix-robert.ts";
import type { Bot } from "./types.ts";

class SequenceRandom implements RandomSource {
  readonly bounds: number[] = [];
  private readonly values: readonly number[];
  private index = 0;

  constructor(values: readonly number[]) {
    this.values = values;
  }

  randrange(bound: number): number {
    this.bounds.push(bound);
    const value = this.values[this.index];
    if (value === undefined || value < 0 || value >= bound) {
      throw new RangeError(`scripted value ${String(value)} is out of range for bound ${bound}`);
    }
    this.index += 1;
    return value;
  }
}

const viewFor = (hand: number[], available: ActionName[]): PlayerView => {
  const game = new Game(1);
  return { ...game.view(0), hand, actions_available: available };
};

const scriptedAction = (
  hand: number[],
  available: ActionName[],
  values: number[]
): { action: Action; random: SequenceRandom } => {
  const random = new SequenceRandom(values);
  const result = createBot(random).chooseAction(viewFor(hand, available));
  if (result instanceof Promise) {
    throw new TypeError("expected a synchronous action");
  }
  return { action: result, random };
};

const syncAction = (agent: Bot, view: PlayerView): Action => {
  const result = agent.chooseAction(view);
  if (result instanceof Promise) {
    throw new TypeError("expected a synchronous action");
  }
  return result;
};

const syncChoice = (agent: Bot, view: PlayerView, offer: Offer): number => {
  const result = agent.respondOffer(view, offer);
  if (typeof result !== "number") {
    throw new TypeError("expected a synchronous choice");
  }
  return result;
};

const offerOf = (pending: Pending): Offer => {
  if (pending.kind === "gift") {
    return { kind: "gift", cards: [...pending.cards] };
  }
  return { kind: "competition", groups: [[...pending.groups[0]], [...pending.groups[1]]] };
};

const playStep = (game: Game, agents: [Bot, Bot]): void => {
  const { waiting } = game;
  if (waiting === null) {
    throw new Error("game stopped waiting without a winner");
  }
  const agent = waiting.seat === 0 ? agents[0] : agents[1];
  const view = game.view(waiting.seat);
  if (waiting.kind === "action") {
    game.applyAction(waiting.seat, syncAction(agent, view));
    return;
  }
  const { pending } = game;
  if (pending === null) {
    throw new Error("choice requested without a pending offer");
  }
  game.applyChoice(waiting.seat, syncChoice(agent, view, offerOf(pending)));
};

const playGame = (seed: number): Game => {
  const game = new Game(seed);
  const agents: [Bot, Bot] = [createBot(new Random(seed * 101)), createBot(new Random(seed * 202))];
  let steps = 0;
  while (game.winner === null && steps < 5000) {
    playStep(game, agents);
    steps += 1;
  }
  return game;
};

await test("both bots play legal actions and responses until games finish", () => {
  for (let seed = 1; seed <= 4; seed += 1) {
    const game = playGame(seed);
    assert.notEqual(game.winner, null);
  }
});

await test("secret and trade_off pick uniformly from hand positions", () => {
  const secret = scriptedAction([0, 0, 1], ["secret"], [0, 2]);
  assert.deepStrictEqual(secret.action, { action: "secret", card: 1 });
  assert.deepStrictEqual(secret.random.bounds, [1, 3]);

  const tradeOff = scriptedAction([0, 1, 2, 3], ["trade_off"], [0, 3, 0]);
  assert.deepStrictEqual(tradeOff.action, { action: "trade_off", cards: [3, 0] });
  assert.deepStrictEqual(tradeOff.random.bounds, [1, 4, 3]);
});

await test("gift samples three cards and competition splits four picks in order", () => {
  const gift = scriptedAction([0, 1, 2, 3, 4], ["gift"], [0, 4, 2, 0]);
  assert.deepStrictEqual(gift.action, { action: "gift", cards: [4, 2, 0] });
  assert.deepStrictEqual(gift.random.bounds, [1, 5, 4, 3]);

  const competition = scriptedAction([0, 1, 2, 3], ["competition"], [0, 0, 0, 0, 0]);
  assert.deepStrictEqual(competition.action, {
    action: "competition",
    groups: [
      [0, 1],
      [2, 3],
    ],
  });
  assert.deepStrictEqual(competition.random.bounds, [1, 4, 3, 2, 1]);
});

await test("responses choose uniformly among gift cards and competition groups", () => {
  const giftRandom = new SequenceRandom([2]);
  const giftOffer: Offer = { kind: "gift", cards: [0, 0, 1] };
  const giftChoice = syncChoice(createBot(giftRandom), viewFor([], []), giftOffer);
  assert.equal(giftChoice, 2);
  assert.deepStrictEqual(giftRandom.bounds, [3]);

  const competitionRandom = new SequenceRandom([1]);
  const competitionOffer: Offer = {
    kind: "competition",
    groups: [
      [0, 1],
      [1, 0],
    ],
  };
  const competitionChoice = syncChoice(createBot(competitionRandom), viewFor([], []), competitionOffer);
  assert.equal(competitionChoice, 1);
  assert.deepStrictEqual(competitionRandom.bounds, [2]);
});

const actionSequence = (seed: number, count: number): string[] => {
  const agent = createBot(new Random(seed));
  const view = viewFor([0, 1, 2, 3, 4, 5], ["competition", "gift", "secret", "trade_off"]);
  const actions: string[] = [];
  for (let step = 0; step < count; step += 1) {
    actions.push(JSON.stringify(syncAction(agent, view)));
  }
  return actions;
};

await test("equally seeded bots replay the same decisions while other seeds diverge", () => {
  const first = actionSequence(77, 16);
  const second = actionSequence(77, 16);
  const other = actionSequence(78, 16);
  assert.deepStrictEqual(first, second);
  assert.ok(new Set(first).size > 1);
  assert.notDeepStrictEqual(first, other);
});

await test("exported bot selects a legal action and a valid response index", () => {
  const game = new Game(2);
  const view = game.view(game.waiting?.seat ?? 0);
  const action = syncAction(bot, view);
  assert.ok(["secret", "trade_off", "gift", "competition"].includes(action.action));
  const choice = syncChoice(bot, view, { kind: "gift", cards: [0, 1, 2] });
  assert.ok(choice >= 0 && choice < 3);
});
