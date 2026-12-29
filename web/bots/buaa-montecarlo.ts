import type { Action, Offer, PlayerView } from "../engine/types.ts";
import {
  actionFromCode,
  collectMoves,
  firstByKey,
  responseMoves,
  responseToOfferIndex,
} from "./buaa-montecarlo-moves.ts";
import { searchMove } from "./buaa-montecarlo-search.ts";
import { buildState } from "./buaa-montecarlo-state.ts";
import type { Bot } from "./types.ts";

export interface BuaaMontecarloOptions {
  budgetMs?: number;
}

const chooseNormal = (view: PlayerView, options: BuaaMontecarloOptions): Action => {
  const state = buildState(view);
  if (state.pending !== null) {
    throw new Error("pending offers must be answered through respondOffer");
  }
  const codes = collectMoves(state.myHand, state.used[state.me]);
  const [single] = codes;
  if (single === undefined) {
    throw new Error("no legal action");
  }
  if (codes.length === 1) {
    return actionFromCode(single);
  }
  if (!state.consistent) {
    return actionFromCode(firstByKey(codes));
  }
  return actionFromCode(searchMove(state, codes, options).code);
};

const chooseResponse = (view: PlayerView, offer: Offer, options: BuaaMontecarloOptions): number => {
  const state = buildState(view, offer);
  const { pending } = state;
  if (pending === null) {
    return 0;
  }
  const codes = responseMoves(pending);
  const [single] = codes;
  if (single === undefined) {
    return 0;
  }
  if (codes.length === 1) {
    return responseToOfferIndex(single, offer);
  }
  if (!state.consistent) {
    return responseToOfferIndex(firstByKey(codes), offer);
  }
  return responseToOfferIndex(searchMove(state, codes, options).code, offer);
};

export const createBuaaMontecarloBot = (options: BuaaMontecarloOptions = {}): Bot => ({
  name: "buaa_montecarlo",
  version: "1",
  chooseAction: (state) => chooseNormal(state, options),
  respondOffer: (state, offer) => chooseResponse(state, offer, options),
});

export const bot: Bot = createBuaaMontecarloBot();
