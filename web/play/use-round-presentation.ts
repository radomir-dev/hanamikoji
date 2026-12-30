import { useEffect, useState } from "react";

import type { PlaySnapshot } from "./types.ts";

export const ROUND_REVEAL_DELAY_MS = 700;

export const useRoundPresentation = (snapshot: PlaySnapshot | null): PlaySnapshot | null => {
  const [previous, setPrevious] = useState<PlaySnapshot | null>(null);
  const [revealedRound, setRevealedRound] = useState<number | null>(null);
  const isRoundEnd = snapshot !== null && snapshot.phase === "round_end";
  useEffect(() => {
    if (snapshot !== null && snapshot.phase !== "round_end") {
      setPrevious(snapshot);
    }
  }, [snapshot]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (isRoundEnd && snapshot !== null && previous !== null && snapshot.round !== revealedRound) {
      timer = setTimeout(() => {
        setRevealedRound(snapshot.round);
      }, ROUND_REVEAL_DELAY_MS);
    }
    return () => {
      if (timer !== undefined) {
        clearTimeout(timer);
      }
    };
  }, [isRoundEnd, revealedRound, snapshot, previous]);
  const showingOld = isRoundEnd && previous !== null && snapshot !== null && snapshot.round !== revealedRound;
  if (!showingOld || snapshot === null || previous === null) {
    return snapshot;
  }
  return { ...snapshot, marks: previous.marks, score: previous.score, geishas: previous.geishas };
};
