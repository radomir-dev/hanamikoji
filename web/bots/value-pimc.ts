import { actionsFromHand } from "../engine/moves.ts";
import { Random } from "../engine/rng.ts";
import type { Action, Offer, PlayerView } from "../engine/types.ts";
import type { Bot } from "./types.ts";
import { envNumber } from "./value-pimc-env.ts";
import type { Network } from "./value-pimc-model.ts";
import { search } from "./value-pimc-search.ts";

const DEFAULT_BUDGET = envNumber("VB_BUDGET", 5);

export interface ChooseOptions {
  budget?: number;
  rng?: Random;
  network?: Network;
  now?: () => number;
}

const defaultRng = (): Random => new Random(Math.floor(Math.random() * Number.MAX_SAFE_INTEGER));

export const chooseAction = (state: PlayerView, options: ChooseOptions = {}): Action => {
  const candidates = actionsFromHand(state.hand, state.actions_available);
  if (candidates.length === 0) {
    throw new Error("no legal actions in state");
  }
  return search({
    state,
    offer: null,
    candidates,
    choose: false,
    budget: options.budget ?? DEFAULT_BUDGET,
    rng: options.rng ?? defaultRng(),
    network: options.network,
    now: options.now,
  });
};

export const chooseOffer = (state: PlayerView, offer: Offer, options: ChooseOptions = {}): number => {
  const candidates = offer.kind === "gift" ? [0, 1, 2] : [0, 1];
  return search({
    state,
    offer,
    candidates,
    choose: true,
    budget: options.budget ?? DEFAULT_BUDGET,
    rng: options.rng ?? defaultRng(),
    network: options.network,
    now: options.now,
  });
};

export const createValuePimcBot = (options: ChooseOptions = {}): Bot => ({
  name: "value_rollout",
  version: "1.0",
  chooseAction: (state) => chooseAction(state, options),
  respondOffer: (state, offer) => chooseOffer(state, offer, options),
});

export const bot: Bot = createValuePimcBot();
