import type { Seat } from "../engine/types.ts";
import { addCardInto } from "./buaa-montecarlo-counts.ts";
import { collectMoves, responseMoves } from "./buaa-montecarlo-moves.ts";
import type { FastRng } from "./buaa-montecarlo-prng.ts";
import { createFastRng, fastIndex } from "./buaa-montecarlo-prng.ts";
import { scoreWorld } from "./buaa-montecarlo-score.ts";
import type { PendingOffer, World } from "./buaa-montecarlo-types.ts";
import { applyNormal, applyResponse, cloneWorld } from "./buaa-montecarlo-world.ts";

const unusedSlots = (used: readonly (readonly boolean[])[]): number => {
  let unused = 0;
  for (const flags of used) {
    for (const flag of flags) {
      if (!flag) {
        unused += 1;
      }
    }
  }
  return unused;
};

const isFinished = (world: World): boolean => unusedSlots(world.used) === 0 && world.pending === null;

const drawIfNeeded = (world: World): void => {
  if (!world.needsDraw || world.deck.length === 0) {
    return;
  }
  const card = world.deck.pop();
  if (card !== undefined) {
    addCardInto(world.hands[world.active], card);
    world.needsDraw = false;
  }
};

const pickResponse = (pending: PendingOffer, rng: FastRng): number | null => {
  const moves = responseMoves(pending);
  if (moves.length === 0) {
    return null;
  }
  return moves[fastIndex(rng, moves.length)] ?? null;
};

const solvePending = (world: World, me: Seat): number => {
  const { pending } = world;
  if (!pending) {
    return scoreWorld(world, me);
  }
  const moves = responseMoves(pending);
  if (moves.length === 0) {
    return scoreWorld(world, me);
  }
  const maximizing = world.active === me;
  let best = maximizing ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
  for (const code of moves) {
    const child = cloneWorld(world);
    applyResponse(child, code);
    const value = solveExact(child, me);
    best = maximizing ? Math.max(best, value) : Math.min(best, value);
  }
  return best;
};

const solveNormal = (world: World, me: Seat): number => {
  drawIfNeeded(world);
  const moves = collectMoves(world.hands[world.active], world.used[world.active]);
  if (moves.length === 0) {
    return scoreWorld(world, me);
  }
  const maximizing = world.active === me;
  let best = maximizing ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
  for (const code of moves) {
    const child = cloneWorld(world);
    applyNormal(child, world.active, code);
    const value = solveExact(child, me);
    best = maximizing ? Math.max(best, value) : Math.min(best, value);
  }
  return best;
};

export const solveExact = (world: World, me: Seat): number => {
  if (isFinished(world)) {
    return scoreWorld(world, me);
  }
  if (world.pending) {
    return solvePending(world, me);
  }
  return solveNormal(world, me);
};

const takeRolloutStep = (world: World, rng: FastRng): boolean => {
  if (world.pending) {
    const response = pickResponse(world.pending, rng);
    if (response === null) {
      return false;
    }
    applyResponse(world, response);
    return true;
  }
  drawIfNeeded(world);
  const moves = collectMoves(world.hands[world.active], world.used[world.active]);
  if (moves.length === 0) {
    return false;
  }
  const code = moves[fastIndex(rng, moves.length)] ?? 0;
  applyNormal(world, world.active, code);
  return true;
};

export const runRollout = (world: World, seed: bigint, me: Seat): number => {
  const rng = createFastRng(seed);
  for (;;) {
    if (isFinished(world)) {
      return scoreWorld(world, me);
    }
    if (unusedSlots(world.used) <= 2) {
      return solveExact(world, me);
    }
    if (!takeRolloutStep(world, rng)) {
      return scoreWorld(world, me);
    }
  }
};
