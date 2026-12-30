import type { Action, PlayerView } from "../engine/types.ts";

const HAND_WEIGHT = 0.05;
const MOMENTUM = 0.1;
const GEISHA_COUNT = 7;

export interface Balance {
  mine: readonly number[];
  theirs: readonly number[];
  secret: number | null;
}

export interface Context {
  view: PlayerView;
  player: number;
  mine: readonly number[];
  theirs: readonly number[];
  keep: readonly number[];
}

export interface Candidate {
  score: number;
  action: Action;
}

export const evaluate = (view: PlayerView, player: number, balance: Balance): number => {
  let total = 0;
  for (let g = 0; g < GEISHA_COUNT; g += 1) {
    const own = (balance.mine[g] ?? 0) + (balance.secret === g ? 1 : 0);
    const diff = own - (balance.theirs[g] ?? 0);
    const value = view.geisha_values[g] ?? 0;
    if (diff > 0) {
      total += value;
    } else if (diff < 0) {
      total -= value;
    } else if (view.geisha_owner[g] === player) {
      total += value;
    } else if (view.geisha_owner[g] === 1 - player) {
      total -= value;
    }
    total += MOMENTUM * value * Math.max(-2, Math.min(2, diff));
  }
  return total;
};

export const keepValues = (view: PlayerView, player: number): number[] => {
  const mine = view.public[player] ?? [];
  const theirs = view.public[1 - player] ?? [];
  const base = evaluate(view, player, { mine, theirs, secret: view.secret });
  const keep: number[] = [];
  for (let g = 0; g < GEISHA_COUNT; g += 1) {
    const bumped = [...mine];
    bumped[g] = (bumped[g] ?? 0) + 1;
    keep.push(evaluate(view, player, { mine: bumped, theirs, secret: view.secret }) - base);
  }
  return keep;
};

export const addCards = (counts: readonly number[], cards: readonly number[]): number[] => {
  const result = [...counts];
  for (const card of cards) {
    result[card] = (result[card] ?? 0) + 1;
  }
  return result;
};

export const handScore = (hand: readonly number[], keep: readonly number[]): number =>
  HAND_WEIGHT * hand.reduce((sum, card) => sum + (keep[card] ?? 0), 0);

export const indexCombinations = (count: number, size: number): number[][] => {
  const results: number[][] = [];
  const walk = (start: number, chosen: number[]): void => {
    if (chosen.length === size) {
      results.push([...chosen]);
      return;
    }
    for (let index = start; index < count; index += 1) {
      chosen.push(index);
      walk(index + 1, chosen);
      chosen.pop();
    }
  };
  walk(0, []);
  return results;
};

export const removePositions = (hand: readonly number[], indices: readonly number[]): number[] => {
  const skip = new Set(indices);
  return hand.filter((_, index) => !skip.has(index));
};
