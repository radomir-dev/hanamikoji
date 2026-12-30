import { actionsFromHand } from "../engine/moves.ts";
import { otherSeat, seatOf } from "../engine/types.ts";
import type { Action, Offer, PlayerView } from "../engine/types.ts";
import type { Bot } from "./types.ts";

const PINK_GESHA = 6;

const isPink = (card: number | null | undefined): number => (card === PINK_GESHA ? 1 : 0);

const countPink = (cards: readonly number[]): number => cards.reduce((total, card) => total + isPink(card), 0);

const pinkEdge = (view: PlayerView, ownAdded = 0, oppAdded = 0): number => {
  const me = seatOf(view.player);
  const opponent = otherSeat(me);
  const own = (view.public[me]?.[PINK_GESHA] ?? 0) + isPink(view.secret) + ownAdded;
  const theirs = (view.public[opponent]?.[PINK_GESHA] ?? 0) + oppAdded;
  return own - theirs;
};

const giftScore = (view: PlayerView, cards: readonly number[]): number => {
  const total = countPink(cards);
  const choices = [...new Set(cards)];
  return Math.min(...choices.map((card) => pinkEdge(view, total - isPink(card), isPink(card))));
};

const competitionScore = (view: PlayerView, groups: readonly [number[], number[]]): number => {
  const left = countPink(groups[0]);
  const right = countPink(groups[1]);
  return Math.min(pinkEdge(view, right, left), pinkEdge(view, left, right));
};

const scoreAction = (view: PlayerView, action: Action): number => {
  if (action.action === "secret") {
    return pinkEdge(view) + isPink(action.card);
  }
  if (action.action === "trade_off") {
    return pinkEdge(view);
  }
  if (action.action === "gift") {
    return giftScore(view, action.cards);
  }
  return competitionScore(view, action.groups);
};

const chooseAction = (view: PlayerView): Action => {
  const actions = actionsFromHand(view.hand, view.actions_available);
  let best: Action | undefined;
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const action of actions) {
    const score = scoreAction(view, action);
    if (best === undefined || score > bestScore) {
      best = action;
      bestScore = score;
    }
  }
  if (best === undefined) {
    throw new Error("no legal action");
  }
  return best;
};

const pickBestIndex = (scores: readonly number[]): number => {
  let best = 0;
  for (let index = 1; index < scores.length; index += 1) {
    if ((scores[index] ?? 0) > (scores[best] ?? 0)) {
      best = index;
    }
  }
  return best;
};

const scoreGiftChoice = (view: PlayerView, cards: readonly number[], index: number): number => {
  const chosen = isPink(cards[index]);
  return pinkEdge(view, countPink(cards) - chosen, chosen);
};

const scoreCompetitionChoice = (view: PlayerView, groups: readonly [number[], number[]], index: number): number => {
  const chosen = countPink(groups[index] ?? []);
  const other = countPink(groups[1 - index] ?? []);
  return pinkEdge(view, other, chosen);
};

const chooseResponse = (view: PlayerView, offer: Offer): number => {
  if (offer.kind === "gift") {
    const scores = offer.cards.map((_, index) => scoreGiftChoice(view, offer.cards, index));
    return pickBestIndex(scores);
  }
  const scores = offer.groups.map((_, index) => scoreCompetitionChoice(view, offer.groups, index));
  return pickBestIndex(scores);
};

export const bot: Bot = {
  name: "five_obsessed",
  version: "1",
  chooseAction: (state) => chooseAction(state),
  respondOffer: (state, offer) => chooseResponse(state, offer),
};
