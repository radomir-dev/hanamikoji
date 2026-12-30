import { useCallback, useEffect, useRef, useState } from "react";

import { seedCards } from "./play-card-deal.ts";
import { firstAvailable } from "./play-card-queries.ts";
import { cardTurnKey, createRuntime, syncRuntime } from "./play-card-sync.ts";
import type { CardRuntime } from "./play-card-sync.ts";
import type { CardPiece } from "./play-cards-model.ts";
import {
  chooseActionState,
  chooseOfferValue,
  cleanSelection,
  confirmSelectionState,
  initialSelection,
  selectionStatus,
  submitSelection,
  toggleSelectionState,
} from "./play-selection-tools.ts";
import type { SelectionState } from "./play-selection-tools.ts";
import { tilesFor } from "./play-tiles.ts";
import type { ActionName, PlaySnapshot } from "./types.ts";

export interface PlayCardsApi {
  pieces: CardPiece[];
  tiles: ReturnType<typeof tilesFor>;
  hand: CardPiece[];
  actionName: ActionName | null;
  selectedIds: string[];
  lockedIds: string[];
  needs: number;
  ready: boolean;
  canConfirm: boolean;
  pickAction: (name: ActionName) => void;
  toggleCard: (id: string) => void;
  confirmGroup: () => void;
  clear: () => void;
  submit: () => void;
  chooseOffer: (index: number) => void;
}

const useCardPieces = (snapshot: PlaySnapshot) => {
  const [pieces, setPieces] = useState(() => seedCards(snapshot));
  const runtime = useRef<CardRuntime | null>(null);
  runtime.current ??= createRuntime(snapshot, pieces);
  const setCards = useCallback((next: CardPiece[]) => {
    if (runtime.current) {
      runtime.current.cards = next;
    }
    setPieces(next);
  }, []);
  useEffect(() => {
    if (runtime.current) {
      syncRuntime(runtime.current, snapshot, setCards);
    }
  }, [snapshot, setCards]);
  const hand = pieces.filter((card) => card.zone === "human-hand");
  return { pieces, hand, setCards, runtime };
};

const useTurnReset = (snapshot: PlaySnapshot, setState: (state: SelectionState) => void) => {
  const turnKey = cardTurnKey(snapshot);
  const lastTurn = useRef(turnKey);
  useEffect(() => {
    if (lastTurn.current !== turnKey) {
      lastTurn.current = turnKey;
      setState(cleanSelection(firstAvailable(snapshot)));
    }
  }, [turnKey, snapshot, setState]);
};

interface SelectionApiDeps {
  snapshot: PlaySnapshot;
  pieces: ReturnType<typeof useCardPieces>;
  state: SelectionState;
  setState: (next: (current: SelectionState) => SelectionState) => void;
  status: { needs: number; ready: boolean; canConfirm: boolean };
  onAction: (action: unknown) => void;
}

const submitSelected = (deps: SelectionApiDeps): void => {
  if (!deps.status.ready) {
    return;
  }
  submitSelection({
    snapshot: deps.snapshot,
    hand: deps.pieces.hand,
    state: deps.state,
    runtime: deps.pieces.runtime,
    setCards: deps.pieces.setCards,
    onAction: deps.onAction,
  });
  deps.setState(() => cleanSelection(deps.state.actionName));
};

const buildSelectionApi = (deps: SelectionApiDeps) => {
  const { pieces, state, setState, status } = deps;
  return {
    actionName: state.actionName,
    selectedIds: state.selectedIds,
    lockedIds: state.lockedIds,
    ...status,
    pickAction: (name: ActionName) => {
      setState(() => chooseActionState(pieces.hand, name));
    },
    toggleCard: (id: string) => {
      setState((current) => toggleSelectionState(current, id));
    },
    confirmGroup: () => {
      setState((current) => confirmSelectionState(current));
    },
    clear: () => {
      setState((current) => cleanSelection(current.actionName));
    },
    submit: () => {
      submitSelected(deps);
    },
  };
};

const useCardSelection = (
  snapshot: PlaySnapshot,
  pieces: ReturnType<typeof useCardPieces>,
  onAction: (action: unknown) => void
) => {
  const [state, setState] = useState(() => initialSelection(snapshot));
  useTurnReset(snapshot, setState);
  const status = selectionStatus(snapshot, state);
  return buildSelectionApi({ snapshot, pieces, state, setState, status, onAction });
};

export const usePlayCards = (
  snapshot: PlaySnapshot,
  onAction: (action: unknown) => void,
  onChoice: (choice: number) => void
): PlayCardsApi => {
  const pieces = useCardPieces(snapshot);
  const selection = useCardSelection(snapshot, pieces, onAction);
  const chooseOffer = (index: number) => {
    const choice = chooseOfferValue(snapshot, index);
    if (choice !== null) {
      onChoice(choice);
    }
  };
  return {
    pieces: pieces.pieces,
    hand: pieces.hand,
    tiles: tilesFor(snapshot),
    ...selection,
    chooseOffer,
  };
};
