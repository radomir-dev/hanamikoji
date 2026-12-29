import { Random } from "../engine/rng.ts";
import type { Action, ActionName, Offer, PlayerView } from "../engine/types.ts";
import type { Bot } from "./types.ts";

export interface RandomSource {
  randrange: (bound: number) => number;
}

const pickCard = (hand: readonly number[], random: RandomSource): number => {
  const card = hand[random.randrange(hand.length)];
  if (card === undefined) {
    throw new Error("cannot pick a card from an empty hand");
  }
  return card;
};

const sampleCards = (hand: readonly number[], count: number, random: RandomSource): number[] => {
  const pool = [...hand];
  const picked: number[] = [];
  for (let index = 0; index < count; index += 1) {
    const position = random.randrange(pool.length);
    const card = pool[position];
    if (card === undefined) {
      throw new Error("cannot sample more cards than the hand holds");
    }
    pool.splice(position, 1);
    picked.push(card);
  }
  return picked;
};

const buildAction = (kind: ActionName, hand: readonly number[], random: RandomSource): Action => {
  if (kind === "secret") {
    return { action: "secret", card: pickCard(hand, random) };
  }
  if (kind === "trade_off") {
    return { action: "trade_off", cards: sampleCards(hand, 2, random) };
  }
  if (kind === "gift") {
    return { action: "gift", cards: sampleCards(hand, 3, random) };
  }
  const picks = sampleCards(hand, 4, random);
  return {
    action: "competition",
    groups: [picks.slice(0, 2), picks.slice(2, 4)],
  };
};

const chooseAction = (view: PlayerView, random: RandomSource): Action => {
  const kind = view.actions_available[random.randrange(view.actions_available.length)];
  if (kind === undefined) {
    throw new Error("no action is available");
  }
  return buildAction(kind, view.hand, random);
};

const chooseResponse = (offer: Offer, random: RandomSource): number => {
  if (offer.kind === "gift") {
    return random.randrange(offer.cards.length);
  }
  return random.randrange(offer.groups.length);
};

export const createBot = (random: RandomSource): Bot => ({
  name: "felix_robert",
  version: "1",
  chooseAction: (view) => chooseAction(view, random),
  respondOffer: (_view, offer) => chooseResponse(offer, random),
});

export const bot: Bot = createBot(new Random(20_261_229));
