import type { Game } from "./rules.ts";
import { ACTION_NAMES } from "./types.ts";
import type { Action, ActionName, Seat } from "./types.ts";
import { IllegalMoveError } from "./validation.ts";

const compareLists = (left: number[], right: number[]): number => {
  const length = Math.min(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    const a = left[index] ?? 0;
    const b = right[index] ?? 0;
    if (a !== b) {
      return a - b;
    }
  }
  return left.length - right.length;
};

const combinations = <T>(items: readonly T[], size: number): T[][] => {
  if (size === 0) {
    return [[]];
  }
  if (items.length < size) {
    return [];
  }
  const [head, ...rest] = items;
  if (head === undefined) {
    return [];
  }
  const selected = combinations(rest, size - 1).map((tail) => [head, ...tail]);
  return [...selected, ...combinations(rest, size)];
};

const combos = (hand: number[], size: number): number[][] => {
  const seen = new Set<string>();
  const result: number[][] = [];
  for (const combo of combinations(hand, size)) {
    const sorted = combo.toSorted((a, b) => a - b);
    const key = sorted.join(",");
    if (!seen.has(key)) {
      seen.add(key);
      result.push(sorted);
    }
  }
  return result.toSorted(compareLists);
};

const canonicalPairing = (left: number[], right: number[]): [number[], number[]] => {
  const pairA = left.toSorted((x, y) => x - y);
  const pairB = right.toSorted((x, y) => x - y);
  const ordered = compareLists(pairA, pairB) <= 0;
  return ordered ? [pairA, pairB] : [pairB, pairA];
};

const addPairing = (seen: Set<string>, result: [number[], number[]][], groups: [number[], number[]]): void => {
  const key = `${groups[0].join(",")}|${groups[1].join(",")}`;
  if (!seen.has(key)) {
    seen.add(key);
    result.push(groups);
  }
};

export const competitionPartitions = (hand: number[]): [number[], number[]][] => {
  const seen = new Set<string>();
  const result: [number[], number[]][] = [];
  for (const combo of combos(hand, 4)) {
    const [a = 0, b = 0, c = 0, d = 0] = combo;
    const pairings: [number[], number[]][] = [
      [
        [a, b],
        [c, d],
      ],
      [
        [a, c],
        [b, d],
      ],
      [
        [a, d],
        [b, c],
      ],
    ];
    for (const [left, right] of pairings) {
      addPairing(seen, result, canonicalPairing(left, right));
    }
  }
  return result;
};

const secretActions = (cards: number[]): Action[] => [...new Set(cards)].map((card) => ({ action: "secret", card }));

const tradeOffActions = (cards: number[]): Action[] =>
  combos(cards, 2).map((pair) => ({ action: "trade_off", cards: pair }));

const giftActions = (cards: number[]): Action[] => combos(cards, 3).map((trio) => ({ action: "gift", cards: trio }));

const competitionActions = (cards: number[]): Action[] =>
  competitionPartitions(cards).map((groups) => ({ action: "competition", groups }));

const actionBuilders: Record<ActionName, (cards: number[]) => Action[]> = {
  secret: secretActions,
  trade_off: tradeOffActions,
  gift: giftActions,
  competition: competitionActions,
};

export const actionsFromHand = (hand: number[], available: readonly ActionName[]): Action[] => {
  const cards = hand.toSorted((a, b) => a - b);
  const options = new Set(available);
  const actions: Action[] = [];
  for (const name of ACTION_NAMES) {
    if (options.has(name)) {
      actions.push(...actionBuilders[name](cards));
    }
  }
  return actions;
};

export const legalActions = (game: Game, seat: Seat): Action[] => {
  const available = ACTION_NAMES.filter((name) => !game.used[seat].has(name));
  return actionsFromHand(game.hands[seat], available);
};

export const legalChoices = (game: Game, chooser: Seat): number[] => {
  if (game.pending === null || game.waiting?.kind !== "choice" || game.waiting.seat !== chooser) {
    throw new IllegalMoveError("not waiting for a choice");
  }
  if (game.pending.kind === "gift") {
    return game.pending.cards.map((_, index) => index);
  }
  return [0, 1];
};
