import type { Action, ActionName } from "../engine/types.ts";
import { pairCounts, pairsOf } from "./triw-normal-counts.ts";
import { possessAbsolute, simulationDifference } from "./triw-normal-eval.ts";
import type { Position } from "./triw-normal-eval.ts";

const securesBothAfterDiscard = (position: Position, first: number, second: number): boolean => {
  const discards = pairCounts(first, second);
  const projection = { discards };
  const firstAfter = possessAbsolute(position, first, projection);
  const secondAfter = possessAbsolute(position, second, projection);
  if (firstAfter !== 1 || secondAfter !== 1) {
    return false;
  }
  return possessAbsolute(position, first) !== 1 && possessAbsolute(position, second) !== 1;
};

export const idealDiscard = (
  position: Position,
  cards: readonly number[],
  available: ReadonlySet<ActionName>
): Action | null => {
  if (!available.has("trade_off")) {
    return null;
  }
  for (const [first, second] of pairsOf(cards)) {
    if (first !== second && securesBothAfterDiscard(position, first, second)) {
      return { action: "trade_off", cards: [first, second] };
    }
  }
  return null;
};

const securingPair = (position: Position, cards: readonly number[]): [number, number] | null => {
  for (const [first, second] of pairsOf(cards)) {
    const projection = { discards: pairCounts(first, second) };
    const firstAfter = possessAbsolute(position, first, projection);
    const secondAfter = possessAbsolute(position, second, projection);
    if (firstAfter === 1 && secondAfter === 1) {
      return [first, second];
    }
  }
  return null;
};

const interestingCandidate = (position: Position, first: number, second: number, current: number): number => {
  const projection = { discards: pairCounts(first, second) };
  const secondAfter = possessAbsolute(position, second, projection);
  if (secondAfter === 1 && possessAbsolute(position, second) !== -1 && second > current) {
    return second;
  }
  const firstAfter = possessAbsolute(position, first, projection);
  if (firstAfter === 1 && possessAbsolute(position, first) !== -1 && first > current) {
    return first;
  }
  return current;
};

const findInterestingCard = (position: Position, cards: readonly number[]): number => {
  let interesting = -1;
  for (const [first, second] of pairsOf(cards)) {
    interesting = interestingCandidate(position, first, second, interesting);
  }
  return interesting;
};

const pairWithLowest = (cards: readonly number[], interesting: number): Action | null => {
  const remaining = [...cards];
  const index = remaining.indexOf(interesting);
  if (index === -1) {
    return null;
  }
  remaining.splice(index, 1);
  const [lowest] = remaining.slice(-1);
  return lowest === undefined ? null : { action: "trade_off", cards: [interesting, lowest] };
};

export const securedDiscard = (
  position: Position,
  cards: readonly number[],
  available: ReadonlySet<ActionName>
): Action | null => {
  if (!available.has("trade_off")) {
    return null;
  }
  const direct = securingPair(position, cards);
  if (direct !== null) {
    return { action: "trade_off", cards: direct };
  }
  const interesting = findInterestingCard(position, cards);
  return interesting === -1 ? null : pairWithLowest(cards, interesting);
};

export const simulatedDiscard = (
  position: Position,
  cards: readonly number[],
  available: ReadonlySet<ActionName>
): Action | null => {
  if (!available.has("trade_off")) {
    return null;
  }
  let bestPair: [number, number] | null = null;
  let bestDifference = Number.NEGATIVE_INFINITY;
  for (const pair of pairsOf(cards)) {
    const [first, second] = pair;
    const difference = simulationDifference(position, { discards: pairCounts(first, second) });
    if (difference > bestDifference) {
      bestDifference = difference;
      bestPair = pair;
    }
  }
  return bestPair === null ? null : { action: "trade_off", cards: [...bestPair] };
};
