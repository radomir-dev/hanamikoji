import { actionsFromHand } from "../engine/moves.ts";
import type { Action, Offer, PlayerView } from "../engine/types.ts";
import { evaluate } from "./claude-ai-eval.ts";
import type { Position } from "./claude-ai-eval.ts";
import { addCards, positionFromView, removeCards } from "./claude-ai-position.ts";

const playedPosition = (
  base: Position,
  played: readonly number[],
  mine: readonly number[],
  theirs: readonly number[]
): Position => ({
  mine: addCards(base.mine, mine),
  theirs: addCards(base.theirs, theirs),
  hand: removeCards(base.hand, played),
  favor: base.favor,
});

const giftOutcome = (base: Position, cards: readonly number[], taken: number): number => {
  const mine = cards.filter((_, index) => index !== taken);
  const theirs = [cards[taken] ?? 0];
  return evaluate(playedPosition(base, cards, mine, theirs));
};

const worstGift = (base: Position, cards: readonly number[]): number => {
  let worst = Number.POSITIVE_INFINITY;
  for (let index = 0; index < cards.length; index += 1) {
    worst = Math.min(worst, giftOutcome(base, cards, index));
  }
  return worst;
};

const competitionOutcome = (base: Position, groups: readonly [number[], number[]], mineIndex: number): number => {
  const mine = groups[mineIndex] ?? [];
  const theirs = groups[1 - mineIndex] ?? [];
  const played = [...(groups[0] ?? []), ...(groups[1] ?? [])];
  return evaluate(playedPosition(base, played, mine, theirs));
};

const scoreAction = (base: Position, action: Action): number => {
  if (action.action === "secret") {
    return evaluate(playedPosition(base, [action.card], [action.card], []));
  }
  if (action.action === "trade_off") {
    return evaluate(playedPosition(base, action.cards, [], []));
  }
  if (action.action === "gift") {
    return worstGift(base, action.cards);
  }
  return Math.min(competitionOutcome(base, action.groups, 0), competitionOutcome(base, action.groups, 1));
};

export const chooseWithNoise = (view: PlayerView, noise: () => number): Action => {
  const base = positionFromView(view);
  const actions = actionsFromHand(view.hand, view.actions_available);
  let best: Action | null = null;
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const action of actions) {
    const score = scoreAction(base, action) + noise();
    if (score > bestScore) {
      bestScore = score;
      best = action;
    }
  }
  if (best === null) {
    throw new Error("no legal action");
  }
  return best;
};

const giftChoiceScore = (base: Position, cards: readonly number[], index: number): number => {
  const chosen = cards[index] ?? 0;
  const others = cards.filter((_, position) => position !== index);
  return evaluate({
    mine: addCards(base.mine, [chosen]),
    theirs: addCards(base.theirs, others),
    hand: base.hand,
    favor: base.favor,
  });
};

const chooseGiftIndex = (base: Position, cards: readonly number[]): number => {
  let bestIndex = 0;
  let bestScore = Number.NEGATIVE_INFINITY;
  for (let index = 0; index < cards.length; index += 1) {
    const score = giftChoiceScore(base, cards, index);
    if (score > bestScore) {
      bestScore = score;
      bestIndex = index;
    }
  }
  return bestIndex;
};

const groupChoiceScore = (base: Position, groups: readonly [number[], number[]], index: number): number => {
  const mine = groups[index] ?? [];
  const theirs = groups[1 - index] ?? [];
  return evaluate({
    mine: addCards(base.mine, mine),
    theirs: addCards(base.theirs, theirs),
    hand: base.hand,
    favor: base.favor,
  });
};

export const chooseOffer = (view: PlayerView, offer: Offer): number => {
  const base = positionFromView(view);
  if (offer.kind === "gift") {
    return chooseGiftIndex(base, offer.cards);
  }
  const first = groupChoiceScore(base, offer.groups, 0);
  const second = groupChoiceScore(base, offer.groups, 1);
  return second > first ? 1 : 0;
};
