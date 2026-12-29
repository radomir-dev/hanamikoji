import type { Action, Offer } from "../engine/types.ts";
import { CARD_TYPES, sameMultiset } from "./buaa-montecarlo-counts.ts";
import type { PendingOffer } from "./buaa-montecarlo-types.ts";

const RESPONSE_KIND = 4;
const CARD_SENTINEL = 7;
const LETTERS = "ABCDEFG";

const slotWeight = (slot: number): number => 8 ** (slot + 1);

const packSlots = (base: number, cards: readonly number[]): number => {
  let code = base;
  for (let slot = 0; slot < 4; slot += 1) {
    const card = cards[slot] ?? CARD_SENTINEL;
    code += card * slotWeight(slot);
  }
  return code;
};

export const packNormal = (kind: number, cards: readonly number[]): number => packSlots(kind, cards);

export const packResponse = (cards: readonly number[]): number => packSlots(RESPONSE_KIND, cards);

export const isResponseCode = (code: number): boolean => code % 8 >= RESPONSE_KIND;

export const moveKind = (code: number): number => code % 8;

export const moveCards = (code: number): number[] => {
  const cards: number[] = [];
  for (let slot = 0; slot < 4; slot += 1) {
    const card = Math.floor(code / slotWeight(slot)) % 8;
    if (card !== CARD_SENTINEL) {
      cards.push(card);
    }
  }
  return cards;
};

const cardsToLetters = (cards: readonly number[]): string => cards.map((card) => LETTERS[card] ?? "").join("");

export const moveKey = (code: number): string => {
  const cards = moveCards(code);
  if (isResponseCode(code)) {
    return `-${cardsToLetters(cards)}`;
  }
  const kind = moveKind(code);
  if (kind === 3) {
    const left = cardsToLetters(cards.slice(0, 2));
    const right = cardsToLetters(cards.slice(2, 4));
    return `${kind + 1}${left}|${right}`;
  }
  return `${kind + 1}${cardsToLetters(cards)}`;
};

const allowsMultiset = (hand: readonly number[], cards: readonly number[]): boolean => {
  let index = 0;
  while (index < cards.length) {
    const card = cards[index] ?? 0;
    let needed = 0;
    while (index < cards.length && cards[index] === card) {
      needed += 1;
      index += 1;
    }
    if ((hand[card] ?? 0) < needed) {
      return false;
    }
  }
  return true;
};

const collectMultisets = (hand: readonly number[], size: number, visit: (cards: number[]) => void): void => {
  const walk = (start: number, remaining: number, chosen: number[]): void => {
    if (remaining === 0) {
      if (allowsMultiset(hand, chosen)) {
        visit(chosen);
      }
      return;
    }
    for (let card = start; card < CARD_TYPES; card += 1) {
      chosen.push(card);
      walk(card, remaining - 1, chosen);
      chosen.pop();
    }
  };
  walk(0, size, []);
};

const collectKind = (hand: readonly number[], kind: number, size: number, out: number[]): void => {
  collectMultisets(hand, size, (cards) => {
    out.push(packNormal(kind, cards));
  });
};

const orderPairing = (cards: readonly number[]): number[] => {
  const [a = 0, b = 0, c = 0, d = 0] = cards;
  const leftKey = a * 8 + b;
  const rightKey = c * 8 + d;
  if (leftKey <= rightKey) {
    return [a, b, c, d];
  }
  return [c, d, a, b];
};

const pairingsOf = (cards: readonly number[]): number[][] => {
  const [a = 0, b = 0, c = 0, d = 0] = cards;
  return [
    [a, b, c, d],
    [a, c, b, d],
    [a, d, b, c],
  ];
};

const addCompetitionMoves = (hand: readonly number[], out: number[]): void => {
  collectMultisets(hand, 4, (cards) => {
    const seen = new Set<number>();
    for (const pairing of pairingsOf(cards)) {
      const ordered = orderPairing(pairing);
      const code = packNormal(3, ordered);
      if (seen.has(code)) {
        continue;
      }
      seen.add(code);
      out.push(code);
    }
  });
};

export const collectMoves = (hand: readonly number[], used: readonly boolean[]): number[] => {
  const moves: number[] = [];
  if (used[0] !== true) {
    collectKind(hand, 0, 1, moves);
  }
  if (used[1] !== true) {
    collectKind(hand, 1, 2, moves);
  }
  if (used[2] !== true) {
    collectKind(hand, 2, 3, moves);
  }
  if (used[3] !== true) {
    addCompetitionMoves(hand, moves);
  }
  return moves;
};

export const responseMoves = (pending: PendingOffer): number[] => {
  if (pending.kind === "gift") {
    const types = [...new Set(pending.cards)].toSorted((a, b) => a - b);
    return types.map((card) => packResponse([card]));
  }
  const left = [...(pending.groups[0] ?? [])].toSorted((a, b) => a - b);
  const right = [...(pending.groups[1] ?? [])].toSorted((a, b) => a - b);
  const moves = [packResponse(left)];
  if (!sameMultiset(left, right)) {
    moves.push(packResponse(right));
  }
  return moves;
};

export const actionFromCode = (code: number): Action => {
  const kind = moveKind(code);
  const cards = moveCards(code);
  if (kind === 0) {
    return { action: "secret", card: cards[0] ?? 0 };
  }
  if (kind === 1) {
    return { action: "trade_off", cards };
  }
  if (kind === 2) {
    return { action: "gift", cards };
  }
  return { action: "competition", groups: [cards.slice(0, 2), cards.slice(2, 4)] };
};

export const responseToOfferIndex = (code: number, offer: Offer): number => {
  const chosen = moveCards(code).toSorted((a, b) => a - b);
  if (offer.kind === "gift") {
    const card = chosen[0] ?? 0;
    const index = offer.cards.indexOf(card);
    return index === -1 ? 0 : index;
  }
  for (const [index, group] of offer.groups.entries()) {
    if (sameMultiset(chosen, group)) {
      return index;
    }
  }
  return 0;
};

const compareKeys = (left: number, right: number): number => {
  const first = moveKey(left);
  const second = moveKey(right);
  if (first === second) {
    return 0;
  }
  return first < second ? -1 : 1;
};

export const sortCodesByKey = (codes: readonly number[]): number[] => [...codes].toSorted(compareKeys);

export const firstByKey = (codes: readonly number[]): number => sortCodesByKey(codes)[0] ?? 0;
