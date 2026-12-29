import assert from "node:assert/strict";
import test from "node:test";

import { Game } from "../engine/rules.ts";
import { legalMoves } from "./uct-mcts-moves.ts";
import { createNode, searchMove, selectChild, ucbScore } from "./uct-mcts-search.ts";
import type { UctNode } from "./uct-mcts-types.ts";

const addChild = (parent: UctNode, choice: number, sum: number, visits: number): UctNode => {
  const child = createNode({ kind: "choice", choice }, parent);
  child.sum = sum;
  child.visits = visits;
  return child;
};

const moveChoices = (game: Game): number[] =>
  legalMoves(game).map((item) => (item.move.kind === "choice" ? item.move.choice : -1));

await test("opponent nodes select the move that is worst for the root player", () => {
  const root = createNode(null, null);
  const goodForRoot = addChild(root, 0, 8, 10);
  const badForRoot = addChild(root, 1, 2, 10);
  root.children.set("good", goodForRoot);
  root.children.set("bad", badForRoot);
  const keys = new Set(["good", "bad"]);
  assert.equal(selectChild(root, keys, true, Math.SQRT2), goodForRoot);
  assert.equal(selectChild(root, keys, false, Math.SQRT2), badForRoot);
  assert.ok(ucbScore(badForRoot, 20, false, Math.SQRT2) > ucbScore(goodForRoot, 20, false, Math.SQRT2));
});

await test("unvisited children are selected before visited ones from either perspective", () => {
  const root = createNode(null, null);
  const visited = addChild(root, 0, 10, 10);
  const fresh = addChild(root, 1, 0, 0);
  root.children.set("visited", visited);
  root.children.set("fresh", fresh);
  const keys = new Set(["visited", "fresh"]);
  assert.equal(selectChild(root, keys, true, Math.SQRT2), fresh);
  assert.equal(selectChild(root, keys, false, Math.SQRT2), fresh);
});

await test("gift responses deduplicate identical offered cards", () => {
  const giftGame = new Game(5);
  const seat = giftGame.waiting?.seat ?? 0;
  giftGame.hands[seat] = [2, 2, 5];
  giftGame.applyAction(seat, { action: "gift", cards: [2, 2, 5] });
  const keys = legalMoves(giftGame).map((item) => item.key);
  assert.deepStrictEqual(keys, ["gift:2", "gift:5"]);
  assert.deepStrictEqual(moveChoices(giftGame), [0, 2]);
});

await test("duplicate action cards do not create duplicate moves", () => {
  const actionGame = new Game(5);
  const seat = actionGame.waiting?.seat ?? 0;
  actionGame.hands[seat] = [0, 0, 1, 1, 2, 2, 3];
  actionGame.used[seat] = new Set();
  const moves = legalMoves(actionGame);
  const keys = moves.map((item) => item.key);
  assert.equal(new Set(keys).size, keys.length);
  const secretCards = moves
    .filter((item) => item.move.kind === "action" && item.move.action.action === "secret")
    .map((item) => (item.move.kind === "action" && item.move.action.action === "secret" ? item.move.action.card : -1));
  assert.deepStrictEqual(secretCards, [0, 1, 2, 3]);
});

await test("search is deterministic for a given seed", () => {
  const game = new Game(3);
  const view = game.view(game.waiting?.seat ?? 0);
  const left = searchMove(view, null, { iterations: 60, seed: 42 });
  const right = searchMove(view, null, { iterations: 60, seed: 42 });
  assert.deepStrictEqual(left, right);
  assert.equal(left.iterations, 60);
});

await test("search respects iteration and wall-clock budgets", () => {
  const game = new Game(3);
  const view = game.view(game.waiting?.seat ?? 0);
  const counted = searchMove(view, null, { iterations: 17, seed: 42 });
  assert.equal(counted.iterations, 17);
  const start = performance.now();
  const timed = searchMove(view, null, { iterations: 1_000_000, budgetMs: 15, seed: 42 });
  const elapsed = performance.now() - start;
  assert.ok(timed.iterations > 0);
  assert.ok(timed.iterations < 1_000_000);
  assert.ok(elapsed < 1000);
});
