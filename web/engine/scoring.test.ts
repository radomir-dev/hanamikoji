import assert from "node:assert/strict";
import test from "node:test";

import { Game } from "./rules.ts";

await test("scoring flips marks and keeps ties", () => {
  const game = new Game(6);
  game.marks = [0, 1, -1, -1, -1, -1, -1];
  game.public = [
    [1, 1, 1, 0, 0, 0, 0],
    [0, 1, 0, 1, 0, 0, 0],
  ];
  game.secrets = [null, null];
  game.scoreRound();
  assert.deepStrictEqual(game.marks.slice(0, 4), [0, 1, 0, 1]);
  assert.equal(game.round, 1);
  assert.equal(game.firstPlayer, 1);
  assert.equal(game.winner, null);
});

await test("geisha majority and points lead win", () => {
  const game = new Game(7);
  game.marks = [0, 0, 0, 0, 1, 1, -1];
  game.public = [
    [0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0],
  ];
  game.secrets = [null, null];
  game.scoreRound();
  assert.equal(game.winner, 0);

  const points = new Game(8);
  points.marks = [0, 0, 0, 1, 1, 1, -1];
  points.public = [
    [0, 0, 0, 0, 0, 0, 2],
    [0, 0, 0, 0, 0, 0, 0],
  ];
  points.secrets = [null, null];
  points.scoreRound();
  assert.deepStrictEqual([points.score(0), points.score(1)], [11, 10]);
  assert.equal(points.winner, 0);
});

await test("higher points beat the other player's fourth geisha", () => {
  const losing = new Game(9);
  losing.marks = [0, 0, 0, 0, 1, 1, 1];
  losing.public = [
    [0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0],
  ];
  losing.secrets = [null, null];
  assert.deepStrictEqual([losing.score(0), losing.score(1)], [9, 12]);
  losing.scoreRound();
  assert.equal(losing.winner, 1);
});

await test("max rounds tiebreak", () => {
  const drawn = new Game(10, 1);
  drawn.marks = [0, 1, -1, -1, -1, -1, -1];
  drawn.public = [
    [0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0],
  ];
  drawn.secrets = [null, null];
  drawn.scoreRound();
  assert.equal(drawn.winner, -1);

  const won = new Game(11, 1);
  won.marks = [0, -1, -1, -1, -1, -1, -1];
  won.public = [
    [0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0],
  ];
  won.secrets = [null, null];
  won.scoreRound();
  assert.equal(won.winner, 0);
});
