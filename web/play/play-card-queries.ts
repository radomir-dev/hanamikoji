import { ACTIONS, ACTION_ORDER } from "../components/cards.tsx";
import type { CardPiece } from "./play-cards-model.ts";
import type { ActionName, PlayHistoryEntry, PlayOffer, PlaySnapshot } from "./types.ts";

export const findHistoryOffer = (
  history: PlayHistoryEntry[],
  action: ActionName,
  seat: number
): PlayHistoryEntry | undefined => history.toReversed().find((entry) => entry.action === action && entry.seat === seat);

export const offerValues = (offer: PlayOffer): number[] => {
  if (offer.kind === "gift") {
    return [...offer.cards];
  }
  return offer.groups.flat();
};

export const needsFor = (action: ActionName | null): number => {
  if (action === null) {
    return 0;
  }
  return ACTIONS[action].needs;
};

export const sortHumanHand = (cards: CardPiece[]): CardPiece[] =>
  cards.toSorted((a, b) => (a.value ?? 99) - (b.value ?? 99));

export const firstAvailable = (snapshot: PlaySnapshot): ActionName | null =>
  ACTION_ORDER.find((name) => snapshot.available_actions.includes(name)) ?? null;

export const preselectedIds = (hand: CardPiece[], action: ActionName | null): string[] => {
  if (action === null || action === "competition" || hand.length !== needsFor(action)) {
    return [];
  }
  return hand.map((card) => card.id);
};
