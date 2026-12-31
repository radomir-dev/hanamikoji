import { reconcileHands, reconcilePublic, seedCards } from "./play-card-deal.ts";
import { botPlayedCards, resolveOffer, takeBotOffer } from "./play-card-moves.ts";
import { findHistoryOffer } from "./play-card-queries.ts";
import type { CardPiece, OfferRef } from "./play-cards-model.ts";
import type { PlayHistoryEntry, PlaySnapshot } from "./types.ts";

export interface CardRefs {
  activeOffer: { current: OfferRef | null };
  humanOffer: { current: OfferRef | null };
}

export interface CardRuntime extends CardRefs {
  cards: CardPiece[];
  previous: PlaySnapshot;
  initialized: boolean;
  turnKey: string;
}

const turnKeyOf = (snapshot: PlaySnapshot): string =>
  `${snapshot.round}-${snapshot.turns_taken}-${snapshot.active_player}`;

export const cardTurnKey = (snapshot: PlaySnapshot): string => turnKeyOf(snapshot);

export const createRuntime = (snapshot: PlaySnapshot, cards: CardPiece[]): CardRuntime => ({
  cards,
  previous: snapshot,
  initialized: false,
  turnKey: turnKeyOf(snapshot),
  activeOffer: { current: null },
  humanOffer: { current: null },
});

const resolveChosenOffer = (
  cards: CardPiece[],
  snapshot: PlaySnapshot,
  holder: { current: OfferRef | null }
): CardPiece[] => {
  const ref = holder.current;
  if (ref === null) {
    return cards;
  }
  const entry: PlayHistoryEntry | undefined = findHistoryOffer(snapshot.history, ref.action, ref.seat);
  if (entry?.choice === undefined || entry.choice === null) {
    return cards;
  }
  holder.current = null;
  return resolveOffer(cards, ref, entry.choice);
};

const activateBotOffer = (
  cards: CardPiece[],
  snapshot: PlaySnapshot,
  holder: { current: OfferRef | null }
): CardPiece[] => {
  if (holder.current !== null || snapshot.phase !== "human_choice" || snapshot.pending === null) {
    return cards;
  }
  const action = snapshot.pending.kind === "gift" ? "gift" : "competition";
  const entry = findHistoryOffer(snapshot.history, action, 0);
  if (entry === undefined || (entry.choice !== undefined && entry.choice !== null)) {
    return cards;
  }
  const taken = takeBotOffer(cards, snapshot.pending);
  holder.current = { offer: snapshot.pending, ids: taken.ids, seat: 0, action };
  return taken.cards;
};

const revealedSecretIds = (cards: CardPiece[], snapshot: PlaySnapshot): string[] => {
  if (snapshot.revealed_secrets === null) {
    return [];
  }
  return cards
    .filter((card) => (card.zone === "human-played" || card.zone === "bot-played") && card.action === "secret")
    .map((card) => card.id);
};

const revealedSecretValue = (card: CardPiece, snapshot: PlaySnapshot): number | null | undefined => {
  if (snapshot.revealed_secrets === null) {
    return null;
  }
  return card.zone === "human-played" ? snapshot.revealed_secrets[1] : snapshot.revealed_secrets[0];
};

const revealSecretCards = (cards: CardPiece[], snapshot: PlaySnapshot): CardPiece[] => {
  const ids = new Set(revealedSecretIds(cards, snapshot));
  if (ids.size === 0) {
    return cards;
  }
  return cards.map((card) => {
    if (!ids.has(card.id)) {
      return card;
    }
    const value = revealedSecretValue(card, snapshot) ?? card.value;
    return { ...card, faceUp: true, value };
  });
};

const isPlayedSecret = (card: CardPiece): boolean =>
  (card.zone === "human-played" || card.zone === "bot-played") && card.action === "secret";

const placeSecretCards = (cards: CardPiece[], snapshot: PlaySnapshot): CardPiece[] => {
  let next = cards;
  for (const card of cards) {
    if (!isPlayedSecret(card) || card.value === null || card.value === undefined) {
      continue;
    }
    const geisha = card.value;
    const side = card.zone === "human-played" ? "human" : "bot";
    const zone: CardPiece["zone"] = side === "human" ? "public-bottom" : "public-top";
    const wanted = snapshot.public[side][geisha] ?? 0;
    const have = next.filter((item) => item.zone === zone && item.geisha === geisha).length;
    if (wanted <= have) {
      continue;
    }
    next = next.map((item) =>
      item.id === card.id ? { ...item, zone, geisha, faceUp: true, action: undefined, slot: undefined } : item
    );
  }
  return next;
};

const applyDelta = (cards: CardPiece[], prev: PlaySnapshot, snapshot: PlaySnapshot, refs: CardRefs): CardPiece[] => {
  let next = resolveChosenOffer(cards, snapshot, refs.humanOffer);
  next = resolveChosenOffer(next, snapshot, refs.activeOffer);
  if (snapshot.history.length > prev.history.length) {
    next = botPlayedCards(next, snapshot, snapshot.history.slice(prev.history.length));
  }
  next = activateBotOffer(next, snapshot, refs.activeOffer);
  next = revealSecretCards(next, snapshot);
  next = placeSecretCards(next, snapshot);
  const keep = new Set(refs.humanOffer.current?.ids);
  return reconcilePublic(reconcileHands(next, snapshot, keep), snapshot);
};

export const syncRuntime = (
  runtime: CardRuntime,
  snapshot: PlaySnapshot,
  setCards: (cards: CardPiece[]) => void
): void => {
  if (!runtime.initialized) {
    runtime.initialized = true;
    runtime.previous = snapshot;
    return;
  }
  if (snapshot.round !== runtime.previous.round) {
    runtime.activeOffer.current = null;
    runtime.humanOffer.current = null;
    runtime.turnKey = turnKeyOf(snapshot);
    runtime.previous = snapshot;
    setCards(seedCards(snapshot));
    return;
  }
  setCards(applyDelta(runtime.cards, runtime.previous, snapshot, runtime));
  runtime.previous = snapshot;
  runtime.turnKey = turnKeyOf(snapshot);
};
