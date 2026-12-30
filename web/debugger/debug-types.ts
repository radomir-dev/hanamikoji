import { GEISHA_VALUES } from "../engine/types.ts";
import type { Pending, Seat } from "../engine/types.ts";
import { IllegalMoveError, cardInt } from "../engine/validation.ts";

export const HUMAN: Seat = 0;
export const BOT: Seat = 1;
export const CARD_COUNTS = GEISHA_VALUES;

export interface DebugWaiting {
  kind: "setup" | "draw" | "reveal" | "action" | "choice" | "none";
  seat: Seat;
}

export const otherSeat = (seat: Seat): Seat => (seat === 0 ? 1 : 0);

export const cardCounts = (cards: readonly number[]): number[] => {
  const counts = Array.from({ length: CARD_COUNTS.length }, () => 0);
  for (const card of cards) {
    counts[card] = (counts[card] ?? 0) + 1;
  }
  return counts;
};

export const trivialOfferChoice = (pending: Pending | null): number | null => {
  if (pending === null) {
    return null;
  }
  if (pending.kind === "gift") {
    return new Set(pending.cards).size === 1 ? 0 : null;
  }
  const sorted = pending.groups.map((group) => group.toSorted((a, b) => a - b));
  return JSON.stringify(sorted[0]) === JSON.stringify(sorted[1]) ? 0 : null;
};

export const validateBotHand = (cards: unknown): number[] => {
  if (!Array.isArray(cards) || cards.length !== 6) {
    throw new IllegalMoveError("bot hand must contain exactly 6 cards");
  }
  const hand = cards.map((card) => cardInt(card)).toSorted((a, b) => a - b);
  const counts = cardCounts(hand);
  for (const [card, count] of counts.entries()) {
    if (count > (CARD_COUNTS[card] ?? 0)) {
      throw new IllegalMoveError(`deck only has ${CARD_COUNTS[card]} copies of card ${card}`);
    }
  }
  return hand;
};

export const parseCards = (value: unknown, size: number): number[] => {
  if (!Array.isArray(value) || value.length !== size) {
    throw new IllegalMoveError(`expected ${size} cards`);
  }
  return value.map((card) => cardInt(card));
};
