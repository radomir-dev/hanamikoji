import { Random } from "../engine/rng.ts";
import type { Action, ActionName, Offer, PlayerView } from "../engine/types.ts";
import type { Bot } from "./types.ts";

const sampleCards = (hand: readonly number[], count: number, rng: Random): number[] => {
  const pool = [...hand];
  const picked: number[] = [];
  for (let index = 0; index < count; index += 1) {
    const target = rng.randrange(pool.length);
    const [card] = pool.splice(target, 1);
    if (card !== undefined) {
      picked.push(card);
    }
  }
  return picked;
};

const cardAt = (cards: readonly number[], index: number): number => cards[index] ?? 0;

const buildAction = (view: PlayerView, kind: ActionName, rng: Random): Action => {
  if (kind === "secret") {
    return { action: "secret", card: cardAt(sampleCards(view.hand, 1, rng), 0) };
  }
  if (kind === "trade_off") {
    return { action: "trade_off", cards: sampleCards(view.hand, 2, rng) };
  }
  if (kind === "gift") {
    return { action: "gift", cards: sampleCards(view.hand, 3, rng) };
  }
  const cards = sampleCards(view.hand, 4, rng);
  rng.shuffle(cards);
  return {
    action: "competition",
    groups: [
      [cardAt(cards, 0), cardAt(cards, 1)],
      [cardAt(cards, 2), cardAt(cards, 3)],
    ],
  };
};

const chooseAction = (view: PlayerView, rng: Random): Action => {
  if (view.actions_available.length === 0) {
    throw new Error("no legal action");
  }
  const kind = view.actions_available[rng.randrange(view.actions_available.length)];
  if (kind === undefined) {
    throw new Error("no legal action");
  }
  return buildAction(view, kind, rng);
};

const chooseResponse = (offer: Offer, rng: Random): number => {
  if (offer.kind === "gift") {
    return rng.randrange(offer.cards.length);
  }
  return rng.randrange(2);
};

export const createRandomBot = (seed: number | bigint = 1): Bot => {
  const rng = new Random(seed);
  return {
    name: "random",
    version: "1",
    chooseAction: (state) => chooseAction(state, rng),
    respondOffer: (_state, offer) => chooseResponse(offer, rng),
  };
};

export const bot: Bot = createRandomBot();
