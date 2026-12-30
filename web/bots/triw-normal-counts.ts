import { CARD_COUNT } from "../engine/types.ts";

export type CardCounts = number[];

export const zeroCounts = (): CardCounts => Array.from({ length: CARD_COUNT }, () => 0);

export const cardAt = (counts: readonly number[] | undefined, card: number): number => counts?.[card] ?? 0;

export const countCards = (cards: readonly number[]): CardCounts => {
  const counts = zeroCounts();
  for (const card of cards) {
    counts[card] = (counts[card] ?? 0) + 1;
  }
  return counts;
};

export const sumCounts = (counts: readonly number[]): number => counts.reduce((total, count) => total + count, 0);

export const pairCounts = (first: number, second: number): CardCounts => {
  const counts = zeroCounts();
  counts[first] = (counts[first] ?? 0) + 1;
  counts[second] = (counts[second] ?? 0) + 1;
  return counts;
};

export const expandCounts = (counts: readonly number[], descending = false): number[] => {
  const cards: number[] = [];
  for (let card = 0; card < CARD_COUNT; card += 1) {
    const copies = cardAt(counts, card);
    for (let copy = 0; copy < copies; copy += 1) {
      cards.push(card);
    }
  }
  return descending ? cards.toReversed() : cards;
};

export const pairsOf = (cards: readonly number[]): [number, number][] => {
  const pairs: [number, number][] = [];
  for (let i = 0; i < cards.length - 1; i += 1) {
    for (let j = i + 1; j < cards.length; j += 1) {
      const first = cards[i];
      const second = cards[j];
      if (first !== undefined && second !== undefined) {
        pairs.push([first, second]);
      }
    }
  }
  return pairs;
};

export const sameCounts = (left: readonly number[], right: readonly number[]): boolean => {
  for (let card = 0; card < CARD_COUNT; card += 1) {
    if (cardAt(left, card) !== cardAt(right, card)) {
      return false;
    }
  }
  return true;
};
