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

const applyDelta = (cards: CardPiece[], prev: PlaySnapshot, snapshot: PlaySnapshot, refs: CardRefs): CardPiece[] => {
  let next = resolveChosenOffer(cards, snapshot, refs.humanOffer);
  next = resolveChosenOffer(next, snapshot, refs.activeOffer);
  if (snapshot.history.length > prev.history.length) {
    next = botPlayedCards(next, snapshot, snapshot.history.slice(prev.history.length));
  }
  next = activateBotOffer(next, snapshot, refs.activeOffer);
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
