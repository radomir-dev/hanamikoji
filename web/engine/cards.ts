import { CARD_COUNT, GEISHA_VALUES } from "./types.ts";

export const CARD_COUNTS = GEISHA_VALUES;

export const fullDeck = (): number[] => {
  const deck: number[] = [];
  for (const [card, count] of CARD_COUNTS.entries()) {
    for (let copy = 0; copy < count; copy += 1) {
      deck.push(card);
    }
  }
  return deck;
};

export const sortedCards = (cards: number[]): number[] => cards.toSorted((a, b) => a - b);

export const emptyGeishaRow = (): number[] => Array.from({ length: CARD_COUNT }, () => 0);
