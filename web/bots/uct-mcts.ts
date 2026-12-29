import { actionsFromHand } from "../engine/moves.ts";
import type { Action, Offer, PlayerView } from "../engine/types.ts";
import type { Bot } from "./types.ts";
import { searchMove } from "./uct-mcts-search.ts";
import type { UctMctsBotOptions } from "./uct-mcts-types.ts";

const fallbackAction = (view: PlayerView): Action => {
  const [first] = actionsFromHand(view.hand, view.actions_available);
  if (!first) {
    throw new Error("no legal action");
  }
  return first;
};

const chooseAction = (view: PlayerView, options: UctMctsBotOptions): Action => {
  const { move } = searchMove(view, null, options);
  if (move?.kind === "action") {
    return move.action;
  }
  return fallbackAction(view);
};

const chooseResponse = (view: PlayerView, offer: Offer, options: UctMctsBotOptions): number => {
  const { move } = searchMove(view, offer, options);
  if (move?.kind === "choice") {
    return move.choice;
  }
  return 0;
};

export const createUctMctsBot = (options: UctMctsBotOptions = {}): Bot => ({
  name: options.name ?? "uct_mcts",
  version: options.version ?? "1",
  chooseAction: (state) => chooseAction(state, options),
  respondOffer: (state, offer) => chooseResponse(state, offer, options),
});

export const bot: Bot = createUctMctsBot();
