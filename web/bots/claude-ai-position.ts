import { CARD_COUNT, otherSeat, seatOf } from "../engine/types.ts";
import type { PlayerView } from "../engine/types.ts";
import type { Position } from "./claude-ai-eval.ts";

const copyRow = (row: readonly number[] | undefined): number[] =>
  Array.from({ length: CARD_COUNT }, (_, card) => row?.[card] ?? 0);

const emptyCounts = (): number[] => Array.from({ length: CARD_COUNT }, () => 0);

export const countCards = (cards: readonly number[]): number[] => {
  const counts = emptyCounts();
  for (const card of cards) {
    counts[card] = (counts[card] ?? 0) + 1;
  }
  return counts;
};

export const addCards = (counts: readonly number[], cards: readonly number[]): number[] => {
  const result = [...counts];
  for (const card of cards) {
    result[card] = (result[card] ?? 0) + 1;
  }
  return result;
};

export const removeCards = (counts: readonly number[], cards: readonly number[]): number[] => {
  const result = [...counts];
  for (const card of cards) {
    result[card] = (result[card] ?? 0) - 1;
  }
  return result;
};

const favorRow = (owners: readonly number[], me: number, opp: number): number[] =>
  owners.map((owner) => {
    if (owner === me) {
      return 1;
    }
    if (owner === opp) {
      return -1;
    }
    return 0;
  });

export const positionFromView = (view: PlayerView): Position => {
  const me = seatOf(view.player);
  const opp = otherSeat(me);
  const publicMine = copyRow(view.public[me]);
  const mine = view.secret === null ? publicMine : addCards(publicMine, [view.secret]);
  return {
    mine,
    theirs: copyRow(view.public[opp]),
    hand: countCards(view.hand),
    favor: favorRow(view.geisha_owner, me, opp),
  };
};
