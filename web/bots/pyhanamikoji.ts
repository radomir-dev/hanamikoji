import { Random } from "../engine/rng.ts";
import type { Action, ActionName, Offer, PlayerView } from "../engine/types.ts";
import type { Bot } from "./types.ts";

const HASH_MODULUS = 2_147_483_647;
const HASH_MULTIPLIER = 48_271;

const hashText = (text: string): number => {
  let hash = 0;
  for (const character of text) {
    const code = character.codePointAt(0) ?? 0;
    hash = (hash * HASH_MULTIPLIER + code) % HASH_MODULUS;
  }
  return hash;
};

const decisionSeed = (view: PlayerView, offer?: Offer): number => {
  const fields = [
    view.player,
    view.round,
    view.turns_taken,
    view.first_player,
    view.active_player,
    view.geisha_owner,
    view.score,
    view.hand,
    view.drawn_card,
    view.secret,
    view.discards,
    view.public,
    view.actions_used,
    view.actions_available,
    view.round_history,
    offer ?? null,
  ];
  return hashText(JSON.stringify(fields));
};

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
  return {
    action: "competition",
    groups: [
      [cardAt(cards, 0), cardAt(cards, 1)],
      [cardAt(cards, 2), cardAt(cards, 3)],
    ],
  };
};

export const chooseAction = (view: PlayerView): Action => {
  if (view.actions_available.length === 0) {
    throw new Error("no legal action");
  }
  const rng = new Random(decisionSeed(view));
  const kind = view.actions_available[rng.randrange(view.actions_available.length)];
  if (kind === undefined) {
    throw new Error("no legal action");
  }
  return buildAction(view, kind, rng);
};

export const respondOffer = (view: PlayerView, offer: Offer): number => {
  const rng = new Random(decisionSeed(view, offer));
  if (offer.kind === "gift") {
    return rng.randrange(offer.cards.length);
  }
  return rng.randrange(2);
};

export const bot: Bot = {
  name: "pyhanamikoji",
  version: "1",
  chooseAction: (state) => chooseAction(state),
  respondOffer: (state, offer) => respondOffer(state, offer),
};
