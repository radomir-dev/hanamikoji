import type { Card } from "./types.ts";

export const countCards = (cards: Card[]): number[] => {
  const counts = Array.from({ length: 7 }, () => 0);
  for (const card of cards) {
    counts[card] = (counts[card] ?? 0) + 1;
  }
  return counts;
};
