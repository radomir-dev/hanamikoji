import type { Action, ActionName } from "../engine/types.ts";
import { countCards, expandCounts, pairsOf } from "./triw-normal-counts.ts";
import { simulationDifference } from "./triw-normal-eval.ts";
import type { Position } from "./triw-normal-eval.ts";

const giftOutcome = (position: Position, mine: [number, number], theirs: number): number =>
  simulationDifference(position, {
    relative: true,
    addMine: countCards(mine),
    addOpp: countCards([theirs]),
  });

const worstGiftOutcome = (position: Position, first: number, second: number, third: number): number => {
  const outcomes = [
    giftOutcome(position, [first, second], third),
    giftOutcome(position, [first, third], second),
    giftOutcome(position, [second, third], first),
  ];
  return Math.min(...outcomes);
};

const triplesOf = (cards: readonly number[]): [number, number, number][] => {
  const triples: [number, number, number][] = [];
  for (let i = 0; i < cards.length - 2; i += 1) {
    const first = cards[i];
    if (first === undefined) {
      continue;
    }
    for (const [second, third] of pairsOf(cards.slice(i + 1))) {
      triples.push([first, second, third]);
    }
  }
  return triples;
};

export const tripleGift = (counts: readonly number[], available: ReadonlySet<ActionName>): Action | null => {
  if (!available.has("gift")) {
    return null;
  }
  for (let geisha = 0; geisha < counts.length; geisha += 1) {
    if ((counts[geisha] ?? 0) >= 3) {
      return { action: "gift", cards: [geisha, geisha, geisha] };
    }
  }
  return null;
};

export const giftBySimulation = (
  position: Position,
  counts: readonly number[],
  available: ReadonlySet<ActionName>
): Action | null => {
  if (!available.has("gift")) {
    return null;
  }
  let bestCards: [number, number, number] | null = null;
  let bestWorst = Number.NEGATIVE_INFINITY;
  for (const triple of triplesOf(expandCounts(counts, true))) {
    const [first, second, third] = triple;
    const worst = worstGiftOutcome(position, first, second, third);
    if (worst > bestWorst) {
      bestWorst = worst;
      bestCards = triple;
    }
  }
  return bestCards === null ? null : { action: "gift", cards: [...bestCards] };
};
