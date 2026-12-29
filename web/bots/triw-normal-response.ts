import type { CompetitionOffer, GiftOffer, PlayerView } from "../engine/types.ts";
import { countCards, sameCounts } from "./triw-normal-counts.ts";
import { positionFromView, simulationDifference } from "./triw-normal-eval.ts";
import type { Position } from "./triw-normal-eval.ts";

const allEqual = (cards: readonly number[]): boolean => cards.every((card) => card === cards[0]);

const giftChoiceDifference = (position: Position, cards: readonly number[], index: number): number => {
  const card = cards[index];
  if (card === undefined) {
    return Number.NEGATIVE_INFINITY;
  }
  const remaining = [...cards];
  remaining.splice(index, 1);
  return simulationDifference(position, {
    relative: true,
    addMine: countCards([card]),
    addOpp: countCards(remaining),
  });
};

export const chooseGiftResponse = (view: PlayerView, offer: GiftOffer): number => {
  const { cards } = offer;
  if (allEqual(cards)) {
    return 0;
  }
  const position = positionFromView(view);
  let bestIndex = 0;
  let bestDifference = Number.NEGATIVE_INFINITY;
  for (let index = 0; index < cards.length; index += 1) {
    const difference = giftChoiceDifference(position, cards, index);
    if (difference > bestDifference) {
      bestDifference = difference;
      bestIndex = index;
    }
  }
  return bestIndex;
};

export const chooseCompetitionResponse = (view: PlayerView, offer: CompetitionOffer): number => {
  const left = countCards(offer.groups[0] ?? []);
  const right = countCards(offer.groups[1] ?? []);
  if (sameCounts(left, right)) {
    return 0;
  }
  const position = positionFromView(view);
  const leftDifference = simulationDifference(position, { relative: true, addMine: left, addOpp: right });
  const rightDifference = simulationDifference(position, { relative: true, addMine: right, addOpp: left });
  return rightDifference > leftDifference ? 1 : 0;
};
