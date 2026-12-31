import type { CardPiece } from "./play-cards-model.ts";
import type { PlaySnapshot } from "./types.ts";

let nextCardId = 1;

export const makeCard = (
  value: number | null,
  faceUp: boolean,
  zone: CardPiece["zone"],
  extra: Partial<CardPiece> = {}
): CardPiece => {
  const card: CardPiece = {
    id: `card-${nextCardId}`,
    kind: "card",
    value,
    faceUp,
    zone,
    ...extra,
  };
  nextCardId += 1;
  return card;
};

const stackKey = (card: CardPiece): string | null => {
  if (card.zone === "human-played" || card.zone === "bot-played") {
    return `${card.zone}-${card.action ?? card.slot ?? ""}`;
  }
  if (card.zone === "public-top" || card.zone === "public-bottom") {
    return `${card.zone}-${card.geisha ?? ""}`;
  }
  return null;
};

export const reindexStacks = (cards: CardPiece[]): CardPiece[] => {
  const counts = new Map<string, number>();
  return cards.map((card) => {
    const key = stackKey(card);
    if (key === null) {
      return card;
    }
    const index = counts.get(key) ?? 0;
    counts.set(key, index + 1);
    return { ...card, stackIndex: index };
  });
};

export const withOfferFallbacks = (pieces: CardPiece[], snapshot: PlaySnapshot): CardPiece[] => {
  const { pending } = snapshot;
  if (pending === null) {
    return pieces;
  }
  const values = pending.kind === "gift" ? pending.cards : pending.groups.flat();
  const missing = values.flatMap((value, slot) =>
    pieces.some((card) => card.zone === "offer" && card.slot === slot)
      ? []
      : [{ id: `offer-fallback-${slot}`, kind: "card" as const, value, faceUp: true, zone: "offer" as const, slot }]
  );
  return missing.length === 0 ? pieces : [...pieces, ...missing];
};
