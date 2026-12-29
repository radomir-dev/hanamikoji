import type { Action, Offer, PlayerView } from "../engine/types.ts";
import { builders } from "./greedy-candidates.ts";
import type { Balance, Context } from "./greedy-eval.ts";
import { addCards, evaluate, keepValues } from "./greedy-eval.ts";
import type { Bot } from "./types.ts";

const chooseAction = (view: PlayerView): Action => {
  const { player, public: rows, actions_available: available } = view;
  const context: Context = {
    view,
    player,
    mine: rows[player] ?? [],
    theirs: rows[1 - player] ?? [],
    keep: keepValues(view, player),
  };
  let best: Action | undefined;
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const name of available) {
    for (const candidate of builders[name](context)) {
      if (best === undefined || candidate.score > bestScore) {
        best = candidate.action;
        bestScore = candidate.score;
      }
    }
  }
  if (best === undefined) {
    throw new Error("no legal action");
  }
  return best;
};

const offerScores = (view: PlayerView, offer: Offer): number[] => {
  const { player, public: rows, secret } = view;
  const mine = rows[player] ?? [];
  const theirs = rows[1 - player] ?? [];
  if (offer.kind === "gift") {
    return offer.cards.map((card, index) => {
      const others = offer.cards.filter((_, other) => other !== index);
      const balance: Balance = { mine: addCards(mine, [card]), theirs: addCards(theirs, others), secret };
      return evaluate(view, player, balance);
    });
  }
  return offer.groups.map((group, index) => {
    const balance: Balance = {
      mine: addCards(mine, group),
      theirs: addCards(theirs, offer.groups[1 - index] ?? []),
      secret,
    };
    return evaluate(view, player, balance);
  });
};

const chooseResponse = (view: PlayerView, offer: Offer): number => {
  const scores = offerScores(view, offer);
  let best = 0;
  for (let index = 1; index < scores.length; index += 1) {
    if ((scores[index] ?? 0) > (scores[best] ?? 0)) {
      best = index;
    }
  }
  return best;
};

export const bot: Bot = {
  name: "greedy",
  version: "1.0",
  chooseAction: (state) => chooseAction(state),
  respondOffer: (state, offer) => chooseResponse(state, offer),
};
