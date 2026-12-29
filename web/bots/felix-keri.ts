import { Random } from "../engine/rng.ts";
import { ACTION_NAMES } from "../engine/types.ts";
import type { Action, Offer, PlayerView } from "../engine/types.ts";
import { hashFields, mixSeed } from "./buaa-montecarlo-prng.ts";
import type { Bot } from "./types.ts";

const OFFER_SALT = 0x51_ed_27_0b;

const offerFields = (offer: Offer): number[] => {
  if (offer.kind === "gift") {
    return [1, ...offer.cards];
  }
  return [2, ...offer.groups[0], 0, ...offer.groups[1]];
};

const stateSeed = (view: PlayerView, offer?: Offer): bigint => {
  const available = view.actions_available.map((name) => ACTION_NAMES.indexOf(name));
  const fields = [view.player, view.round, view.turns_taken, view.active_player, ...view.hand, ...available];
  const base = hashFields(fields);
  return offer === undefined ? base : mixSeed(base, hashFields([OFFER_SALT, ...offerFields(offer)]));
};

const sample = (rng: Random, hand: number[], count: number): number[] => {
  const pool = [...hand];
  rng.shuffle(pool);
  return pool.slice(0, count);
};

const competitionGroups = (rng: Random, hand: number[]): [number[], number[]] => {
  const picks = sample(rng, hand, 4);
  return [picks.slice(0, 2), picks.slice(2, 4)];
};

const chooseNormal = (view: PlayerView, rng: Random): Action => {
  const available = new Set(view.actions_available);
  if (available.has("secret")) {
    return { action: "secret", card: Math.max(...view.hand) };
  }
  if (available.has("trade_off")) {
    const cards = [...view.hand].toSorted((a, b) => a - b).slice(0, 2);
    return { action: "trade_off", cards };
  }
  if (available.has("gift")) {
    return { action: "gift", cards: sample(rng, view.hand, 3) };
  }
  return { action: "competition", groups: competitionGroups(rng, view.hand) };
};

const highestCardIndex = (cards: number[]): number => {
  let best = 0;
  for (let index = 1; index < cards.length; index += 1) {
    if ((cards[index] ?? 0) > (cards[best] ?? 0)) {
      best = index;
    }
  }
  return best;
};

const chooseOffer = (offer: Offer, rng: Random, smarterReact: boolean): number => {
  if (offer.kind === "competition") {
    return rng.randrange(2);
  }
  if (smarterReact) {
    return highestCardIndex(offer.cards);
  }
  return rng.randrange(offer.cards.length);
};

export interface SyncBot extends Bot {
  chooseAction: (state: PlayerView) => Action;
  respondOffer: (state: PlayerView, offer: Offer) => number;
}

export const createFelixKeriBot = (smarterReact: boolean): SyncBot => ({
  name: smarterReact ? "felix_smarter_keri" : "felix_keri",
  version: "1",
  chooseAction: (state) => chooseNormal(state, new Random(stateSeed(state))),
  respondOffer: (state, offer) => chooseOffer(offer, new Random(stateSeed(state, offer)), smarterReact),
});

export const bot: SyncBot = createFelixKeriBot(false);
