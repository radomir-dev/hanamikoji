import { makeCard, reindexStacks } from "./play-card-factory.ts";
import type { CardPiece } from "./play-cards-model.ts";
import type { PlaySnapshot } from "./types.ts";

export const seedCards = (snapshot: PlaySnapshot): CardPiece[] => {
  const cards: CardPiece[] = [];
  for (const value of snapshot.hand) {
    cards.push(makeCard(value, true, "human-hand"));
  }
  for (let index = 0; index < snapshot.hand_counts.bot; index += 1) {
    cards.push(makeCard(null, false, "bot-hand"));
  }
  for (const [geisha, count] of snapshot.public.bot.entries()) {
    for (let index = 0; index < count; index += 1) {
      cards.push(makeCard(geisha, true, "public-top", { geisha }));
    }
  }
  for (const [geisha, count] of snapshot.public.human.entries()) {
    for (let index = 0; index < count; index += 1) {
      cards.push(makeCard(geisha, true, "public-bottom", { geisha }));
    }
  }
  return reindexStacks(cards);
};

const reconcileHumanHand = (cards: CardPiece[], hand: number[], keep: Set<string>): CardPiece[] => {
  const keptIds = new Set<string>();
  const remaining = [...hand];
  for (const card of cards) {
    if (card.zone !== "human-hand" || keep.has(card.id)) {
      continue;
    }
    const index = remaining.indexOf(card.value ?? -1);
    if (index !== -1) {
      remaining.splice(index, 1);
      keptIds.add(card.id);
    }
  }
  const kept = cards.filter((card) => card.zone !== "human-hand" || keep.has(card.id) || keptIds.has(card.id));
  const added = remaining.map((value) => makeCard(value, true, "human-hand"));
  return [...added, ...kept];
};

const reconcileBotHand = (cards: CardPiece[], count: number): CardPiece[] => {
  const botCards = cards.filter((card) => card.zone === "bot-hand");
  if (botCards.length > count) {
    const drop = new Set(botCards.slice(count).map((card) => card.id));
    return cards.filter((card) => !drop.has(card.id));
  }
  const next = [...cards];
  for (let index = botCards.length; index < count; index += 1) {
    const card = makeCard(null, false, "bot-hand");
    const first = next.findIndex((item) => item.zone === "bot-hand");
    if (first === -1) {
      next.unshift(card);
    } else {
      next.splice(first, 0, card);
    }
  }
  return next;
};

export const reconcileHands = (cards: CardPiece[], snapshot: PlaySnapshot, keep: Set<string>): CardPiece[] =>
  reconcileBotHand(reconcileHumanHand(cards, snapshot.hand, keep), snapshot.hand_counts.bot);

const reconcilePublicSide = (
  cards: CardPiece[],
  counts: number[],
  zone: "public-top" | "public-bottom"
): CardPiece[] => {
  let next = cards;
  for (const [geisha, count] of counts.entries()) {
    const current = next.filter((card) => card.zone === zone && card.geisha === geisha);
    if (current.length > count) {
      const drop = new Set(current.slice(count).map((card) => card.id));
      next = next.filter((card) => !drop.has(card.id));
    }
    const additions: CardPiece[] = [];
    const missing = count - next.filter((card) => card.zone === zone && card.geisha === geisha).length;
    for (let index = 0; index < missing; index += 1) {
      additions.push(makeCard(geisha, true, zone, { geisha }));
    }
    next = [...next, ...additions];
  }
  return next;
};

export const reconcilePublic = (cards: CardPiece[], snapshot: PlaySnapshot): CardPiece[] => {
  const top = reconcilePublicSide(cards, snapshot.public.bot, "public-top");
  return reindexStacks(reconcilePublicSide(top, snapshot.public.human, "public-bottom"));
};
