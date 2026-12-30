import { ACTIONS } from "../components/cards.tsx";
import { reindexStacks } from "./play-card-factory.ts";
import { offerValues } from "./play-card-queries.ts";
import type { CardPiece, OfferRef } from "./play-cards-model.ts";
import type { ActionName, PlayHistoryEntry, PlayOffer, PlaySnapshot } from "./types.ts";

const updateCards = (cards: CardPiece[], ids: string[], patch: Partial<CardPiece>): CardPiece[] => {
  const set = new Set(ids);
  return cards.map((card) => (set.has(card.id) ? { ...card, ...patch } : card));
};

export const moveToPlayed = (
  cards: CardPiece[],
  ids: string[],
  spec: { owner: "human" | "bot"; action: ActionName; used: readonly string[] }
): CardPiece[] => {
  let slot = spec.used.includes("secret") ? 1 : 0;
  if (spec.action === "secret") {
    slot = 0;
  }
  const zone = spec.owner === "human" ? "human-played" : "bot-played";
  const faceUp = spec.owner === "human" && spec.action === "trade_off";
  return reindexStacks(updateCards(cards, ids, { zone, slot, faceUp, action: spec.action }));
};

export const takeBotOffer = (cards: CardPiece[], offer: PlayOffer): { cards: CardPiece[]; ids: string[] } => {
  const values = offerValues(offer);
  const picked = cards.filter((card) => card.zone === "bot-hand").slice(0, values.length);
  const ids = picked.map((card) => card.id);
  const set = new Set(ids);
  const next = cards.map((card) => {
    if (!set.has(card.id)) {
      return card;
    }
    const index = ids.indexOf(card.id);
    return { ...card, zone: "offer" as const, slot: index, value: values[index] ?? null, faceUp: false };
  });
  return { cards: next, ids };
};

export const moveHumanOffer = (cards: CardPiece[], ids: string[], offer: PlayOffer): CardPiece[] => {
  const values = offerValues(offer);
  const set = new Set(ids);
  return cards.map((card) => {
    if (!set.has(card.id)) {
      return card;
    }
    const index = ids.indexOf(card.id);
    return { ...card, zone: "offer" as const, slot: index, value: values[index] ?? card.value, faceUp: true };
  });
};

const offerSide = (ref: OfferRef, index: number, choice: number): "chosen" | "other" => {
  if (ref.offer.kind === "gift") {
    return index === choice ? "chosen" : "other";
  }
  const group = index < 2 ? 0 : 1;
  return group === choice ? "chosen" : "other";
};

const placedPaper = (card: CardPiece, values: number[], index: number, zone: CardPiece["zone"]): CardPiece => ({
  ...card,
  zone,
  geisha: values[index],
  faceUp: true,
  slot: undefined,
  action: undefined,
});

export const resolveOffer = (cards: CardPiece[], ref: OfferRef, choice: number): CardPiece[] => {
  const values = offerValues(ref.offer);
  const humanChooses = ref.seat === 0;
  const chosenZone: CardPiece["zone"] = humanChooses ? "public-bottom" : "public-top";
  const otherZone: CardPiece["zone"] = humanChooses ? "public-top" : "public-bottom";
  const next = cards.map((card) => {
    const index = ref.ids.indexOf(card.id);
    if (index === -1) {
      return card;
    }
    const side = offerSide(ref, index, choice);
    return placedPaper(card, values, index, side === "chosen" ? chosenZone : otherZone);
  });
  return reindexStacks(next);
};

export const botPlayedCards = (
  cards: CardPiece[],
  snapshot: PlaySnapshot,
  entries: PlayHistoryEntry[]
): CardPiece[] => {
  let next = cards;
  for (const entry of entries) {
    if (entry.seat !== 0 || (entry.action !== "secret" && entry.action !== "trade_off")) {
      continue;
    }
    const count = ACTIONS[entry.action].needs;
    const ids = next
      .filter((card) => card.zone === "bot-hand")
      .slice(0, count)
      .map((card) => card.id);
    next = moveToPlayed(next, ids, { owner: "bot", action: entry.action, used: snapshot.used.bot });
  }
  return next;
};
