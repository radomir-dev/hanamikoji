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

const loadData = async (): Promise<Pick<PlayUiState, "bots" | "session">> => {
  const [bots, session] = await Promise.all([fetchBots(), fetchPlaySession()]);
  if (session === null || !isFinished(session)) {
    return { bots, session };
  }
  try {
    await endPlay();
  } catch {
    // the finished game can still be cleared locally when the server has no session
  }
  return { bots, session: null };
};

export const usePlayStore = () => {
  const [state, setState] = useState<PlayUiState>(INITIAL);
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const data = await loadData();
        if (!cancelled) {
          setState((current) => ({ ...current, ...data, loading: false }));
        }
      } catch (error) {
        if (!cancelled) {
          setState((current) => ({ ...current, loading: false, loadError: errorMessage(error) }));
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);
  return { state, setState };
};
