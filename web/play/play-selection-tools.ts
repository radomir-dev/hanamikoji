import { actionPayload } from "./play-api.ts";
import { moveHumanOffer, moveToPlayed } from "./play-card-moves.ts";
import { needsFor, offerChoices, preselectedIds } from "./play-card-queries.ts";
import type { CardRuntime } from "./play-card-sync.ts";
import type { CardPiece } from "./play-cards-model.ts";
import type { ActionName, PlayOffer, PlaySnapshot } from "./types.ts";

export interface SelectionState {
  actionName: ActionName | null;
  selectedIds: string[];
  lockedIds: string[];
}

export interface SelectionStatus {
  needs: number;
  ready: boolean;
  canConfirm: boolean;
}

export const initialSelection = (snapshot: PlaySnapshot): SelectionState => ({
  actionName: snapshot.available_actions[0] ?? null,
  selectedIds: [],
  lockedIds: [],
});

export const cleanSelection = (actionName: ActionName | null): SelectionState => ({
  actionName,
  selectedIds: [],
  lockedIds: [],
});

export const chooseActionState = (hand: CardPiece[], name: ActionName): SelectionState => ({
  actionName: name,
  selectedIds: preselectedIds(hand, name),
  lockedIds: [],
});

const limitFor = (actionName: ActionName | null): number => (actionName === "competition" ? 2 : needsFor(actionName));

export const toggleSelectionState = (state: SelectionState, id: string): SelectionState => {
  if (state.lockedIds.includes(id)) {
    return state;
  }
  if (state.selectedIds.includes(id)) {
    return { ...state, selectedIds: state.selectedIds.filter((item) => item !== id) };
  }
  if (state.selectedIds.length >= limitFor(state.actionName)) {
    return state;
  }
  return { ...state, selectedIds: [...state.selectedIds, id] };
};

export const confirmSelectionState = (state: SelectionState): SelectionState => {
  if (state.actionName !== "competition" || state.lockedIds.length > 0 || state.selectedIds.length !== 2) {
    return state;
  }
  return { ...state, lockedIds: [...state.selectedIds], selectedIds: [] };
};

export const selectionStatus = (snapshot: PlaySnapshot, state: SelectionState): SelectionStatus => {
  const grouped = state.actionName === "competition";
  const active = snapshot.phase === "human_action" && state.actionName !== null;
  const selected = state.selectedIds.length;
  const locked = state.lockedIds.length;
  const canConfirm = active && grouped && locked === 0 && selected === 2;
  const ready = active && (grouped ? locked === 2 && selected === 2 : selected === needsFor(state.actionName));
  return { needs: needsFor(state.actionName), ready, canConfirm };
};

const pickCards = (hand: CardPiece[], ids: string[]): number[] =>
  ids
    .map((id) => hand.find((card) => card.id === id))
    .map((card) => card?.value)
    .filter((value): value is number => value !== undefined && value !== null);

const offerOf = (actionName: "gift" | "competition", values: number[]): PlayOffer => {
  if (actionName === "gift") {
    return { kind: "gift", cards: values };
  }
  return { kind: "competition", groups: [values.slice(0, 2), values.slice(2, 4)] };
};

interface SubmitDeps {
  snapshot: PlaySnapshot;
  hand: CardPiece[];
  state: SelectionState;
  runtime: { current: CardRuntime | null };
  setCards: (cards: CardPiece[]) => void;
  onAction: (action: unknown) => void;
}

const playSelectedAction = (
  deps: {
    snapshot: PlaySnapshot;
    runtime: SubmitDeps["runtime"];
    setCards: SubmitDeps["setCards"];
    onAction: SubmitDeps["onAction"];
  },
  actionName: "secret" | "trade_off" | "gift" | "competition",
  ids: string[],
  values: number[]
): void => {
  if (actionName === "secret" || actionName === "trade_off") {
    deps.setCards(
      moveToPlayed(deps.runtime.current?.cards ?? [], ids, {
        owner: "human",
        action: actionName,
        used: deps.snapshot.used.human,
      })
    );
  } else {
    const offer = offerOf(actionName, values);
    if (deps.runtime.current) {
      deps.runtime.current.humanOffer.current = { offer, ids, seat: 1, action: actionName };
    }
    deps.setCards(moveHumanOffer(deps.runtime.current?.cards ?? [], ids, offer));
  }
  deps.onAction(actionPayload(actionName, values));
};

export const submitSelection = (deps: SubmitDeps): void => {
  const { state, snapshot, hand } = deps;
  if (state.actionName === null || snapshot.phase !== "human_action") {
    return;
  }
  const grouped = state.actionName === "competition";
  const ids = grouped ? [...state.lockedIds, ...state.selectedIds] : state.selectedIds;
  playSelectedAction(deps, state.actionName, ids, pickCards(hand, ids));
};

export const chooseOfferValue = (snapshot: PlaySnapshot, index: number): number | null => {
  if (snapshot.phase !== "human_choice" || snapshot.pending === null) {
    return null;
  }
  return offerChoices(snapshot.pending, index);
};
