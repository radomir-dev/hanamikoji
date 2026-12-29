import { ACTION_NAMES, CARD_COUNT } from "./types.ts";
import type { Action, ActionName, Seat } from "./types.ts";

export class IllegalMoveError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IllegalMoveError";
  }
}

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isActionName = (value: unknown): value is ActionName =>
  typeof value === "string" && ACTION_NAMES.some((name) => name === value);

export const cardInt = (value: unknown): number => {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value >= CARD_COUNT) {
    throw new IllegalMoveError(`invalid card: ${String(value)}`);
  }
  return value;
};

export const cardList = (value: unknown, size: number): number[] => {
  if (!Array.isArray(value) || value.length !== size) {
    throw new IllegalMoveError(`expected ${size} cards`);
  }
  return value.map((card) => cardInt(card));
};

export const parseAction = (value: unknown): Action => {
  if (!isRecord(value)) {
    throw new IllegalMoveError("action must be an object");
  }
  const name = value.action;
  if (!isActionName(name)) {
    throw new IllegalMoveError(`unknown action: ${String(name)}`);
  }
  if (name === "secret") {
    return { action: name, card: cardInt(value.card) };
  }
  if (name === "trade_off") {
    return { action: name, cards: cardList(value.cards, 2) };
  }
  if (name === "gift") {
    return { action: name, cards: cardList(value.cards, 3) };
  }
  const { groups } = value;
  if (!Array.isArray(groups) || groups.length !== 2) {
    throw new IllegalMoveError("competition needs two groups");
  }
  return {
    action: name,
    groups: [cardList(groups[0], 2), cardList(groups[1], 2)],
  };
};

export const take = (hands: [number[], number[]], player: Seat, cards: number[]): void => {
  const hand = hands[player];
  const counts = Array.from({ length: CARD_COUNT }, () => 0);
  for (const card of hand) {
    counts[card] = (counts[card] ?? 0) + 1;
  }
  for (const card of cards) {
    const available = counts[card] ?? 0;
    if (available <= 0) {
      throw new IllegalMoveError(`player ${player} does not hold enough cards of ${card}`);
    }
    counts[card] = available - 1;
  }
  for (const card of cards) {
    const index = hand.indexOf(card);
    hand.splice(index, 1);
  }
};
