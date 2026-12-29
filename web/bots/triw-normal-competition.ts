import type { Action, ActionName } from "../engine/types.ts";
import { CARD_COUNT } from "../engine/types.ts";
import { countCards, expandCounts, pairCounts } from "./triw-normal-counts.ts";
import { possessAbsolute, simulationDifference } from "./triw-normal-eval.ts";
import type { Position } from "./triw-normal-eval.ts";

type Pairing = [number[], number[]];

const maxCount = (counts: readonly number[]): number => {
  let maximum = 0;
  for (const count of counts) {
    maximum = Math.max(maximum, count);
  }
  return maximum;
};

const lastDuplicated = (counts: readonly number[]): number => {
  let result = -1;
  for (let geisha = 0; geisha < CARD_COUNT; geisha += 1) {
    if ((counts[geisha] ?? 0) === 2) {
      result = geisha;
    }
  }
  return result;
};

const removeOne = (cards: number[], value: number): void => {
  const index = cards.indexOf(value);
  if (index !== -1) {
    cards.splice(index, 1);
  }
};

const fourCards = (ascending: readonly number[], duplicated: number): [number, number, number, number] | null => {
  const rest = [...ascending];
  removeOne(rest, duplicated);
  removeOne(rest, duplicated);
  const [low, high] = rest;
  if (low === undefined || high === undefined) {
    return null;
  }
  return [low, high, duplicated, duplicated];
};

const fourCardPairings = (ascending: readonly number[]): Pairing[] => {
  const [a, b, c, d] = ascending;
  if (a === undefined || b === undefined || c === undefined || d === undefined) {
    return [];
  }
  return [
    [
      [a, c],
      [b, d],
    ],
    [
      [a, b],
      [c, d],
    ],
    [
      [a, d],
      [b, c],
    ],
  ];
};

const duplicatePairings = (ascending: readonly number[], duplicated: number): Pairing[] => {
  const cards = fourCards(ascending, duplicated);
  if (cards === null) {
    return [];
  }
  const [low, high, copy] = cards;
  return [
    [
      [copy, low],
      [copy, high],
    ],
    [
      [copy, copy],
      [low, high],
    ],
  ];
};

const competitionAction = (left: number[], right: number[]): Action => ({
  action: "competition",
  groups: [left, right],
});

const specialPairCompetition = (
  position: Position,
  ascending: readonly number[],
  duplicated: number
): Action | null => {
  const cards = fourCards(ascending, duplicated);
  if (cards === null) {
    return null;
  }
  const [low, high] = cards;
  const splitProjection = {
    addMine: pairCounts(duplicated, low),
    addOpp: pairCounts(duplicated, high),
  };
  const groupedProjection = {
    addMine: pairCounts(duplicated, duplicated),
    addOpp: pairCounts(low, high),
  };
  const split = possessAbsolute(position, duplicated, splitProjection);
  const grouped = possessAbsolute(position, duplicated, groupedProjection);
  if (split === -1 && grouped !== 0) {
    return competitionAction([duplicated, duplicated], [low, high]);
  }
  if (split === 1) {
    return competitionAction([duplicated, low], [duplicated, high]);
  }
  return null;
};

const forcedCompetition = (ascending: readonly number[]): Action | null => {
  const [a, b, c, d] = ascending;
  if (a === undefined || b === undefined || c === undefined || d === undefined) {
    return null;
  }
  return competitionAction([a, b], [c, d]);
};

const worstPairingOutcome = (position: Position, left: readonly number[], right: readonly number[]): number => {
  const leftCounts = countCards(left);
  const rightCounts = countCards(right);
  const leftMine = simulationDifference(position, { addMine: leftCounts, addOpp: rightCounts });
  const rightMine = simulationDifference(position, { addMine: rightCounts, addOpp: leftCounts });
  return Math.min(leftMine, rightMine);
};

const bestPairing = (position: Position, pairings: readonly Pairing[]): Action | null => {
  let best: Pairing | null = null;
  let bestWorst = Number.NEGATIVE_INFINITY;
  for (const [left, right] of pairings) {
    const worst = worstPairingOutcome(position, left, right);
    if (worst > bestWorst) {
      bestWorst = worst;
      best = [left, right];
    }
  }
  if (best === null) {
    return null;
  }
  return competitionAction([...best[0]], [...best[1]]);
};

export const competitionChoice = (
  position: Position,
  counts: readonly number[],
  available: ReadonlySet<ActionName>
): Action | null => {
  if (!available.has("competition")) {
    return null;
  }
  const maximum = maxCount(counts);
  const ascending = expandCounts(counts, false);
  if (maximum === 3 || maximum === 4) {
    return forcedCompetition(ascending);
  }
  if (maximum === 2) {
    const duplicated = lastDuplicated(counts);
    if (duplicated === -1) {
      return null;
    }
    const special = specialPairCompetition(position, ascending, duplicated);
    return special ?? bestPairing(position, duplicatePairings(ascending, duplicated));
  }
  return bestPairing(position, fourCardPairings(ascending));
};
