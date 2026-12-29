import { CARD_COUNTS } from "../engine/cards.ts";

export const CARD_TYPES = CARD_COUNTS.length;

export const emptyCounts = (): number[] => Array.from({ length: CARD_TYPES }, () => 0);

export const countCards = (cards: readonly number[]): number[] => {
  const counts = emptyCounts();
  for (const card of cards) {
    counts[card] = (counts[card] ?? 0) + 1;
  }
  return counts;
};

export const copyRow = (row: readonly number[] | undefined): number[] =>
  Array.from({ length: CARD_TYPES }, (_, card) => row?.[card] ?? 0);

export const addCardInto = (counts: number[], card: number): void => {
  counts[card] = (counts[card] ?? 0) + 1;
};

export const addCountsInto = (counts: number[], source: readonly number[]): void => {
  for (let card = 0; card < CARD_TYPES; card += 1) {
    counts[card] = (counts[card] ?? 0) + (source[card] ?? 0);
  }
};

export const addCardsInto = (counts: number[], cards: readonly number[]): void => {
  for (const card of cards) {
    addCardInto(counts, card);
  }
};

export const removeCardsFrom = (counts: number[], cards: readonly number[]): void => {
  for (const card of cards) {
    counts[card] = (counts[card] ?? 0) - 1;
  }
};

export const sumCounts = (counts: readonly number[]): number => counts.reduce((total, count) => total + count, 0);

export const sameMultiset = (left: readonly number[], right: readonly number[]): boolean => {
  const first = [...left].toSorted((a, b) => a - b);
  const second = [...right].toSorted((a, b) => a - b);
  if (first.length !== second.length) {
    return false;
  }
  return first.every((card, index) => card === second[index]);
};
