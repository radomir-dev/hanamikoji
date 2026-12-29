import { otherSeat, seatOf } from "../engine/types.ts";
import type { Offer, PlayerView, Seat } from "../engine/types.ts";

const MOMENTUM = 0.1;
const GEISHAS = 7;

interface Position {
  view: PlayerView;
  player: Seat;
  mine: readonly number[];
  theirs: readonly number[];
  secret: number | null;
}

const addCards = (counts: readonly number[], cards: readonly number[]): number[] => {
  const result = [...counts];
  for (const card of cards) {
    result[card] = (result[card] ?? 0) + 1;
  }
  return result;
};

const geishaBase = (position: Position, geisha: number, diff: number, value: number): number => {
  const owner = position.view.geisha_owner[geisha] ?? -1;
  if (diff > 0) {
    return value;
  }
  if (diff < 0) {
    return -value;
  }
  if (owner === position.player) {
    return value;
  }
  if (owner === otherSeat(position.player)) {
    return -value;
  }
  return 0;
};

const evaluate = (position: Position): number => {
  let total = 0;
  for (let geisha = 0; geisha < GEISHAS; geisha += 1) {
    const diff = (position.mine[geisha] ?? 0) + (position.secret === geisha ? 1 : 0) - (position.theirs[geisha] ?? 0);
    const value = position.view.geisha_values[geisha] ?? 0;
    total += geishaBase(position, geisha, diff, value);
    total += MOMENTUM * value * Math.max(-2, Math.min(2, diff));
  }
  return total;
};

const scoreWith = (position: Position, addMine: readonly number[], addTheirs: readonly number[]): number =>
  evaluate({
    view: position.view,
    player: position.player,
    mine: addCards(position.mine, addMine),
    theirs: addCards(position.theirs, addTheirs),
    secret: position.secret,
  });

const giftScores = (position: Position, cards: readonly number[]): number[] =>
  cards.map((card, index) =>
    scoreWith(
      position,
      [card],
      cards.filter((_, other) => other !== index)
    )
  );

const optionScores = (position: Position, offer: Offer): number[] => {
  if (offer.kind === "gift") {
    return giftScores(position, offer.cards);
  }
  return offer.groups.map((group, index) => scoreWith(position, group, offer.groups[1 - index] ?? []));
};

export const pickBestIndex = (scores: readonly number[]): number => {
  let best = 0;
  for (let index = 1; index < scores.length; index += 1) {
    if ((scores[index] ?? 0) > (scores[best] ?? 0)) {
      best = index;
    }
  }
  return best;
};

export const greedyOnOffer = (view: PlayerView, offer: Offer): number => {
  const player = seatOf(view.player);
  const position: Position = {
    view,
    player,
    mine: view.public[player] ?? [],
    theirs: view.public[otherSeat(player)] ?? [],
    secret: view.secret,
  };
  return pickBestIndex(optionScores(position, offer));
};
