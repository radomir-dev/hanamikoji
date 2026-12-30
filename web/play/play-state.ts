import { useEffect, useState } from "react";

import { endPlay, errorMessage, fetchBots, fetchPlaySession } from "./play-api.ts";
import type { PlayBotOption, PlaySnapshot } from "./types.ts";

export interface PlayUiState {
  bots: PlayBotOption[];
  session: PlaySnapshot | null;
  loading: boolean;
  loadError: string;
  busy: boolean;
  actionError: string;
  starting: boolean;
  formError: string;
}

const INITIAL: PlayUiState = {
  bots: [],
  session: null,
  loading: true,
  loadError: "",
  busy: false,
  actionError: "",
  starting: false,
  formError: "",
};

const isFinished = (session: PlaySnapshot): boolean => session.phase === "game_over" || session.phase === "error";

const loadData = (): Pick<PlayUiState, "bots" | "session"> => {
  const bots = fetchBots();
  const session = fetchPlaySession();
  if (session === null || !isFinished(session)) {
    return { bots, session };
  }
  endPlay();
  return { bots, session: null };
};

export const usePlayStore = () => {
  const [state, setState] = useState<PlayUiState>(INITIAL);
  useEffect(() => {
    let cancelled = false;
    const load = () => {
      try {
        const data = loadData();
        if (!cancelled) {
          setState((current) => ({ ...current, ...data, loading: false }));
        }
      } catch (error) {
        if (!cancelled) {
          setState((current) => ({ ...current, loading: false, loadError: errorMessage(error) }));
        }
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);
  return { state, setState };
};
