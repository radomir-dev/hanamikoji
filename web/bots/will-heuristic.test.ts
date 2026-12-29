import assert from "node:assert/strict";
import test from "node:test";

import { Game } from "../engine/rules.ts";
import { ACTION_NAMES } from "../engine/types.ts";
import type { ActionName, Offer, PlayerView } from "../engine/types.ts";
import {
  bot,
  createWillBot,
  createWillClever,
  createWillMax,
  createWillMin,
  createWillRandom,
} from "./will-heuristic.ts";
import type { WillBot } from "./will-heuristic.ts";

const baseView = new Game(1).view(0);

const makeView = (hand: number[], available: ActionName[]): PlayerView => ({
  ...baseView,
  hand,
  actions_available: available,
});

const offerFor = (game: Game): Offer => {
  const { pending } = game;
  if (!pending) {
    throw new Error("no pending offer");
  }
  if (pending.kind === "gift") {
    return { kind: "gift", cards: [...pending.cards] };
  }
  return { kind: "competition", groups: [[...pending.groups[0]], [...pending.groups[1]]] };
};

const playWithBot = (player: WillBot, seed: number, moves: unknown[] = []): number => {
  const game = new Game(seed);
  for (let steps = 0; steps < 400 && game.winner === null; steps += 1) {
    const { waiting } = game;
    if (!waiting) {
      break;
    }
    const view = game.view(waiting.seat);
    if (waiting.kind === "action") {
      const action = player.chooseAction(view);
      moves.push(action);
      game.applyAction(waiting.seat, action);
    } else {
      const choice = player.respondOffer(view, offerFor(game));
      moves.push(choice);
      game.applyChoice(waiting.seat, choice);
    }
  }
  return moves.length;
};

await test("all modes make only legal moves over complete games", () => {
  assert.ok(playWithBot(bot, 1) > 0);
  for (const mode of ["max", "min", "clever", "random"] as const) {
    assert.ok(playWithBot(createWillBot(mode, 9), 2) > 0);
  }
});

await test("max and min select extreme card combinations", () => {
  const hand = [0, 1, 2, 3, 4, 5, 6];
  const max = createWillMax(1);
  const min = createWillMin(1);
  const view = (name: ActionName): PlayerView => makeView(hand, [name]);
  assert.deepStrictEqual(max.chooseAction(view("secret")), { action: "secret", card: 6 });
  assert.deepStrictEqual(min.chooseAction(view("secret")), { action: "secret", card: 0 });
  assert.deepStrictEqual(max.chooseAction(view("trade_off")), { action: "trade_off", cards: [5, 6] });
  assert.deepStrictEqual(min.chooseAction(view("trade_off")), { action: "trade_off", cards: [0, 1] });
  assert.deepStrictEqual(max.chooseAction(view("gift")), { action: "gift", cards: [4, 5, 6] });
  assert.deepStrictEqual(min.chooseAction(view("gift")), { action: "gift", cards: [0, 1, 2] });
  assert.deepStrictEqual(max.chooseAction(view("competition")), {
    action: "competition",
    groups: [
      [3, 4],
      [5, 6],
    ],
  });
  assert.deepStrictEqual(min.chooseAction(view("competition")), {
    action: "competition",
    groups: [
      [0, 1],
      [2, 3],
    ],
  });
});

await test("max and min answer gift offers by rank", () => {
  const view = makeView([], []);
  const gift: Offer = { kind: "gift", cards: [1, 5, 3] };
  const max = createWillMax(1);
  const min = createWillMin(1);
  assert.equal(max.respondOffer(view, gift), 1);
  assert.equal(min.respondOffer(view, gift), 2);
  assert.equal(max.respondOffer(view, { kind: "gift", cards: [0, 0, 0] }), 2);
  assert.equal(max.respondOffer(view, { kind: "gift", cards: [2, 2, 0] }), 0);
  const random = createWillRandom(1);
  assert.ok([0, 1, 2].includes(random.respondOffer(view, gift)));
});

await test("max and min answer competition offers by group rank", () => {
  const view = makeView([], []);
  const competition: Offer = {
    kind: "competition",
    groups: [
      [0, 1],
      [2, 3],
    ],
  };
  const max = createWillMax(1);
  const min = createWillMin(1);
  assert.equal(max.respondOffer(view, competition), 1);
  assert.equal(min.respondOffer(view, competition), 0);
  const tied: Offer = {
    kind: "competition",
    groups: [
      [1, 2],
      [0, 3],
    ],
  };
  assert.equal(max.respondOffer(view, tied), 1);
  assert.equal(min.respondOffer(view, tied), 1);
  assert.equal(createWillClever(1).respondOffer(view, competition), 1);
  const random = createWillRandom(1);
  assert.ok([0, 1].includes(random.respondOffer(view, competition)));
});

await test("clever favors trade_off among four actions", () => {
  const view = makeView([0, 1, 2, 3, 4, 5, 6], [...ACTION_NAMES]);
  const clever = createWillClever(7);
  const counts: Record<ActionName, number> = { secret: 0, trade_off: 0, gift: 0, competition: 0 };
  for (let draw = 0; draw < 400; draw += 1) {
    const action = clever.chooseAction(view);
    counts[action.action] += 1;
  }
  assert.ok(counts.trade_off > counts.secret);
  assert.ok(counts.trade_off > counts.gift);
  assert.ok(counts.trade_off > counts.competition);
});

await test("clever selects extreme cards for its chosen action", () => {
  const single = createWillClever(7);
  assert.deepStrictEqual(single.chooseAction(makeView([0, 2, 5, 6], ["gift"])), {
    action: "gift",
    cards: [2, 5, 6],
  });
});

await test("seeded bots replay identical games and different seeds diverge", () => {
  for (const mode of ["max", "min", "clever", "random"] as const) {
    const first: unknown[] = [];
    const second: unknown[] = [];
    playWithBot(createWillBot(mode, 42), 11, first);
    playWithBot(createWillBot(mode, 42), 11, second);
    assert.ok(first.length > 0);
    assert.deepStrictEqual(first, second);
  }
  const left: unknown[] = [];
  const right: unknown[] = [];
  playWithBot(createWillRandom(1), 11, left);
  playWithBot(createWillRandom(2), 11, right);
  assert.notDeepStrictEqual(left, right);
});
