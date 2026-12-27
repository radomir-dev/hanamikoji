import type { Dispatch, SetStateAction } from "react";

import { endPlay, errorMessage, startPlay } from "./play-api.ts";
import type { PlayUiState } from "./play-state.ts";
import type { PlaySnapshot } from "./types.ts";

export type SetPlayState = Dispatch<SetStateAction<PlayUiState>>;

export const startGame = async (
  setState: SetPlayState,
  botName: string,
  first: number,
  opponent: string | null
): Promise<void> => {
  setState((current) => ({ ...current, starting: true, formError: "", actionError: "" }));
  try {
    const session = await startPlay(botName, first, opponent);
    setState((current) => ({ ...current, session, starting: false }));
  } catch (error) {
    setState((current) => ({ ...current, starting: false, formError: errorMessage(error) }));
  }
};

export const runCommand = async (setState: SetPlayState, command: () => Promise<PlaySnapshot>): Promise<void> => {
  setState((current) => ({ ...current, busy: true, actionError: "" }));
  try {
    const session = await command();
    setState((current) => ({ ...current, session, busy: false }));
  } catch (error) {
    setState((current) => ({ ...current, busy: false, actionError: errorMessage(error) }));
  }
};

export const resetGame = async (setState: SetPlayState): Promise<void> => {
  setState((current) => ({ ...current, busy: true, actionError: "" }));
  try {
    await endPlay();
  } catch {
    // the game can still be reset locally when the server has no session
  }
  setState((current) => ({ ...current, session: null, busy: false }));
};
