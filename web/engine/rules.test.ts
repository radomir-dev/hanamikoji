import assert from "node:assert/strict";
import test from "node:test";

import { fullDeck } from "./cards.ts";
import { Game } from "./rules.ts";
import { IllegalMoveError } from "./validation.ts";

const countCards = (game: Game): number[] => {
  const counts = Array.from({ length: 7 }, () => 0);
  for (const hand of game.hands) {
    for (const card of hand) {
      counts[card] = (counts[card] ?? 0) + 1;
    }
  }
  counts[game.removed] = (counts[game.removed] ?? 0) + 1;
  for (const card of game.drawPile) {
    counts[card] = (counts[card] ?? 0) + 1;
  }
  return counts;
};

const assertIllegal = (game: Game, player: 0 | 1, action: unknown): void => {
  assert.throws(() => {
    game.applyAction(player, action);
  }, IllegalMoveError);
};

await test("deck composition and determinism", () => {
  const game = new Game(42);
  const expected = Array.from({ length: 7 }, () => 0);
  for (const card of fullDeck()) {
    expected[card] = (expected[card] ?? 0) + 1;
  }
  assert.deepStrictEqual(countCards(game), expected);
  assert.equal(game.hands[0].length, 7);
  assert.equal(game.hands[1].length, 6);
  assert.equal(game.drawPile.length, 7);

  const other = new Game(42);
  assert.deepStrictEqual(game.view(0), other.view(0));
  assert.deepStrictEqual(game.hands, other.hands);
  assert.deepStrictEqual(game.drawPile, other.drawPile);
});

await test("view hides opponent hidden information", () => {
  const game = new Game(7);
  game.hands[0] = [5, 1, 2, 3, 4, 6, 6].toSorted((a, b) => a - b);
  game.hands[1] = [0, 0, 1, 1, 2, 2];
  game.drawPile = [0];
  game.applyAction(0, { action: "secret", card: 5 });
  const mine = game.view(0);
  const theirs = game.view(1);
  assert.equal(mine.secret, 5);
  assert.equal(theirs.secret, null);
  assert.equal((theirs.unseen_counts[5] ?? 0) - (mine.unseen_counts[5] ?? 0), 1);
  assert.equal(mine.hand.length, 6);
});

await test("gift requires opponent choice and places cards", () => {
  const game = new Game(3);
  game.hands[0] = [0, 0, 1, 2, 3, 4];
  game.used[0] = new Set();
  const offer = [1, 2, 3];
  game.applyAction(0, { action: "gift", cards: offer });
  assert.deepStrictEqual(game.waiting, { kind: "choice", seat: 1 });
  assert.equal(game.pending?.kind, "gift");
  assert.throws(() => {
    game.applyChoice(0, 2);
  }, IllegalMoveError);
  assert.throws(() => {
    game.applyChoice(1, 3);
  }, IllegalMoveError);
  game.applyChoice(1, 0);
  assert.equal(game.public[1][1], 1);
  assert.equal(game.public[0][2], 1);
  assert.equal(game.public[0][3], 1);
  assert.deepStrictEqual(game.waiting, { kind: "action", seat: 1 });
  assert.equal(game.hands[0].length, 3);
});

await test("competition choice places groups", () => {
  const game = new Game(4);
  game.hands[0] = [1, 1, 2, 2, 5, 6];
  game.applyAction(0, {
    action: "competition",
    groups: [
      [1, 1],
      [2, 2],
    ],
  });
  assert.deepStrictEqual(game.waiting, { kind: "choice", seat: 1 });
  game.applyChoice(1, 1);
  assert.equal(game.public[1][2], 2);
  assert.equal(game.public[0][1], 2);
  assert.equal(game.public[1][1], 0);
  assert.equal(game.public[0][2], 0);
});

await test("illegal actions are rejected", () => {
  const game = new Game(5);
  const card = game.hands[0][0] ?? 0;
  assertIllegal(game, 1, { action: "secret", card });
  assertIllegal(game, 0, { action: "secret", card: 9 });
  assertIllegal(game, 0, { action: "gift", cards: [0, 1] });
  game.applyAction(0, { action: "secret", card });
  assertIllegal(game, 0, { action: "secret", card });
});

await test("missing cards are rejected", () => {
  const game = new Game(5);
  const missing = Array.from({ length: 7 }, (_, index) => index).find((value) => !game.hands[0].includes(value));
  if (missing !== undefined) {
    assertIllegal(game, 0, { action: "secret", card: missing });
  }
});

await test("round history masks hidden cards", () => {
  const game = new Game(12);
  game.hands[0] = [5, 1, 2, 3, 4, 6, 6].toSorted((a, b) => a - b);
  game.hands[1] = [0, 0, 1, 1, 2, 2];
  game.drawPile = [0, 1];
  game.applyAction(0, { action: "secret", card: 5 });
  assert.deepStrictEqual(game.view(0).round_history[0]?.cards, [5]);
  assert.deepStrictEqual(game.view(1).round_history[0]?.cards, [null]);
});

await test("round history records resolved choices", () => {
  const game = new Game(12);
  game.hands[0] = [5, 1, 2, 3, 4, 6, 6].toSorted((a, b) => a - b);
  game.hands[1] = [0, 0, 1, 1, 2, 2];
  game.drawPile = [0, 1];
  const offer = game.hands[1].slice(0, 3);
  game.applyAction(0, { action: "secret", card: 5 });
  game.applyAction(1, { action: "gift", cards: offer });
  assert.equal(game.view(0).round_history.at(-1)?.choice, null);
  game.applyChoice(0, 1);
  for (const player of [0, 1] as const) {
    const entry = game.view(player).round_history.at(-1);
    assert.equal(entry?.action, "gift");
    assert.equal(entry?.choice, 1);
    assert.deepStrictEqual(entry?.cards, offer);
  }
});
