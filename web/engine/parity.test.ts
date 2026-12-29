import assert from "node:assert/strict";
import test from "node:test";

import { legalActions, legalChoices } from "./moves.ts";
import { loadParityFixture } from "./parity-fixture.ts";
import type { CheckpointFixture, GameFixture, MoveFixture, SampleFixture } from "./parity-fixture.ts";
import { Random } from "./rng.ts";
import { Game } from "./rules.ts";
import { cloneGame, sampleGame } from "./sampling.ts";
import { seatOf } from "./types.ts";
import type { Offer } from "./types.ts";

const playMove = (game: Game, move: MoveFixture): void => {
  const seat = seatOf(move.seat);
  if ("action" in move) {
    game.applyAction(seat, move.action);
    return;
  }
  game.applyChoice(seat, move.choice);
};

const checkLegal = (game: Game, checkpoint: CheckpointFixture): void => {
  if (checkpoint.actions !== null) {
    assert.ok(game.waiting?.kind === "action", `expected action state after ${checkpoint.after}`);
    assert.deepStrictEqual(legalActions(game, game.waiting.seat), checkpoint.actions);
  }
  if (checkpoint.choices !== null) {
    assert.ok(game.waiting?.kind === "choice", `expected choice state after ${checkpoint.after}`);
    assert.deepStrictEqual(legalChoices(game, game.waiting.seat), checkpoint.choices);
  }
};

const checkCheckpoint = (game: Game, checkpoint: CheckpointFixture, seed: number): void => {
  assert.deepStrictEqual([game.view(0), game.view(1)], checkpoint.views, `seed ${seed} after ${checkpoint.after}`);
  checkLegal(game, checkpoint);
};

const checkpointMap = (fixture: GameFixture): Map<number, CheckpointFixture> => {
  const checkpoints = new Map<number, CheckpointFixture>();
  for (const checkpoint of fixture.checkpoints) {
    checkpoints.set(checkpoint.after, checkpoint);
  }
  return checkpoints;
};

const checkFinal = (game: Game, fixture: GameFixture): void => {
  assert.equal(game.winner, fixture.final.winner, `seed ${fixture.seed}`);
  assert.equal(game.round, fixture.final.round, `seed ${fixture.seed}`);
  assert.deepStrictEqual([game.score(0), game.score(1)], fixture.final.score);
  assert.deepStrictEqual([game.geishaCount(0), game.geishaCount(1)], fixture.final.geishas);
  assert.deepStrictEqual(game.marks, fixture.final.marks);
};

const verifyGame = (fixture: GameFixture): void => {
  const game = new Game(fixture.seed, fixture.max_rounds);
  const checkpoints = checkpointMap(fixture);
  const initial = checkpoints.get(0);
  if (initial) {
    checkCheckpoint(game, initial, fixture.seed);
  }
  for (const [index, move] of fixture.moves.entries()) {
    playMove(game, move);
    const checkpoint = checkpoints.get(index + 1);
    if (checkpoint) {
      checkCheckpoint(game, checkpoint, fixture.seed);
    }
  }
  checkFinal(game, fixture);
};

await test("seeded games match Python views, legal moves and outcomes", () => {
  for (const fixture of loadParityFixture().games) {
    verifyGame(fixture);
  }
});

const offerFromGame = (game: Game): Offer | null => {
  const { pending } = game;
  if (!pending) {
    return null;
  }
  if (pending.kind === "gift") {
    return { kind: "gift", cards: [...pending.cards] };
  }
  const groups: [number[], number[]] = [[...(pending.groups[0] ?? [])], [...(pending.groups[1] ?? [])]];
  return { kind: "competition", groups };
};

const checkSamplePiles = (sampled: Game, expected: Record<string, unknown>): void => {
  assert.deepStrictEqual(sampled.hands, expected.hands);
  assert.deepStrictEqual(sampled.drawPile, expected.draw_pile);
  assert.deepStrictEqual(sampled.removed, expected.removed);
  assert.deepStrictEqual(sampled.secrets, expected.secrets);
  assert.deepStrictEqual(sampled.discards, expected.discards);
  assert.deepStrictEqual([[...sampled.used[0]].toSorted(), [...sampled.used[1]].toSorted()], expected.used);
};

const checkSampleState = (sampled: Game, expected: Record<string, unknown>): void => {
  assert.deepStrictEqual(sampled.waiting ? [sampled.waiting.kind, sampled.waiting.seat] : null, expected.waiting);
  assert.deepStrictEqual(sampled.pending, expected.pending);
  assert.deepStrictEqual(sampled.drawn, expected.drawn);
  assert.deepStrictEqual(sampled.round, expected.round);
  assert.deepStrictEqual(sampled.firstPlayer, expected.first_player);
  assert.deepStrictEqual(sampled.marks, expected.marks);
  assert.deepStrictEqual(sampled.public, expected.public);
  assert.deepStrictEqual(sampled.turnsTaken, expected.turns_taken);
  assert.deepStrictEqual(sampled.history, expected.history);
};

const verifySample = (fixture: SampleFixture): void => {
  const source = new Game(fixture.source.seed, fixture.source.max_rounds);
  for (const move of fixture.source.moves) {
    playMove(source, move);
  }
  const hero = seatOf(fixture.hero);
  const sampled = sampleGame(source.view(hero), offerFromGame(source), new Random(fixture.rng_seed));
  checkSamplePiles(sampled, fixture.expected);
  checkSampleState(sampled, fixture.expected);
  assert.deepStrictEqual([sampled.view(0), sampled.view(1)], fixture.expected.views, fixture.name);
};

await test("sampled hidden states match Python for the same seed", () => {
  for (const fixture of loadParityFixture().samples) {
    verifySample(fixture);
  }
});

await test("cloning preserves state and isolates mutations", () => {
  const game = new Game(15);
  const card = game.hands[0][0] ?? 0;
  game.applyAction(0, { action: "secret", card });
  const copy = cloneGame(game);
  assert.deepStrictEqual([copy.view(0), copy.view(1)], [game.view(0), game.view(1)]);
  assert.deepStrictEqual(copy.hands, game.hands);
  assert.deepStrictEqual(copy.drawPile, game.drawPile);
  copy.marks[0] = 0;
  copy.drawPile.pop();
  copy.hands[0].pop();
  assert.notDeepStrictEqual(copy.marks, game.marks);
  assert.notEqual(copy.drawPile.length, game.drawPile.length);
  assert.notEqual(copy.hands[0].length, game.hands[0].length);
});
