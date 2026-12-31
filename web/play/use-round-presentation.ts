import { useEffect, useState } from "react";
import type { Dispatch, SetStateAction } from "react";

import type { PlaySnapshot } from "./types.ts";

const HIGHLIGHT_MS = 1000;
const MOVE_MS = 500;
const TAIL_HOLD_MS = 1000;
const GEISHA_COUNT = 7;
const SECRET_PAUSE_MS = 500;
const SECRET_REVEAL_MS = 700;
const SECRET_PLACE_MS = 700;

type SecretStage = "hidden" | "revealed" | "placed";
type SetPresent = Dispatch<SetStateAction<PresentState | null>>;
type Timer = ReturnType<typeof setTimeout>;

interface PresentState {
  round: number;
  marks: number[];
  highlighted: number | null;
  secretStage: SecretStage;
}

const changedCount = (oldMarks: number[], newMarks: number[]): number =>
  oldMarks.reduce((count, mark, index) => count + (mark === newMarks[index] ? 0 : 1), 0);

const hasSecrets = (snapshot: PlaySnapshot): boolean =>
  snapshot.revealed_secrets?.some((card) => card !== null && card !== undefined) ?? false;

const secretBaseMs = (presenting: boolean): number =>
  presenting ? SECRET_PAUSE_MS + SECRET_REVEAL_MS + SECRET_PLACE_MS : 0;

const tokenElapsedMs = (oldMarks: number[], newMarks: number[]): number =>
  GEISHA_COUNT * HIGHLIGHT_MS + changedCount(oldMarks, newMarks) * MOVE_MS;

const presentationDelay = (oldMarks: number[], newMarks: number[], presenting: boolean): number =>
  secretBaseMs(presenting) + tokenElapsedMs(oldMarks, newMarks) + TAIL_HOLD_MS;

const setHighlighted = (setPresent: SetPresent, round: number, geisha: number): void => {
  setPresent((prev) => (prev?.round === round ? { ...prev, highlighted: geisha } : prev));
};

const setMark = (setPresent: SetPresent, round: number, geisha: number, mark: number): void => {
  setPresent((prev) => {
    if (prev?.round !== round) {
      return prev;
    }
    const marks = [...prev.marks];
    marks[geisha] = mark;
    return { ...prev, marks };
  });
};

const setSecretStage = (setPresent: SetPresent, round: number, stage: SecretStage): void => {
  setPresent((prev) => (prev?.round === round ? { ...prev, secretStage: stage } : prev));
};

const buildSecretTimeline = (round: number, presenting: boolean, setPresent: SetPresent): Timer[] => {
  if (!presenting) {
    return [];
  }
  return [
    setTimeout(() => {
      setSecretStage(setPresent, round, "revealed");
    }, SECRET_PAUSE_MS),
    setTimeout(() => {
      setSecretStage(setPresent, round, "placed");
    }, SECRET_PAUSE_MS + SECRET_REVEAL_MS),
  ];
};

interface TimelineOptions {
  round: number;
  oldMarks: number[];
  newMarks: number[];
  baseDelay: number;
  setPresent: SetPresent;
}

const buildTimeline = (options: TimelineOptions): Timer[] => {
  const { round, oldMarks, newMarks, baseDelay, setPresent } = options;
  const timers: Timer[] = [];
  let elapsed = baseDelay;
  for (let geisha = 0; geisha < GEISHA_COUNT; geisha += 1) {
    timers.push(
      setTimeout(() => {
        setHighlighted(setPresent, round, geisha);
      }, elapsed)
    );
    elapsed += HIGHLIGHT_MS;
    const mark = newMarks[geisha] ?? -1;
    if (mark !== (oldMarks[geisha] ?? -1)) {
      timers.push(
        setTimeout(() => {
          setMark(setPresent, round, geisha, mark);
        }, elapsed)
      );
      elapsed += MOVE_MS;
    }
  }
  return timers;
};

const activePresentation = (present: PresentState | null, round: number): PresentState | null =>
  present !== null && present.round === round ? present : null;

const displaySnapshot = (
  snapshot: PlaySnapshot,
  previous: PlaySnapshot,
  present: PresentState | null
): PlaySnapshot => {
  const active = activePresentation(present, snapshot.round);
  const stage = active?.secretStage ?? "placed";
  const publicCounts = stage === "placed" ? snapshot.public : previous.public;
  const revealed = stage === "hidden" ? null : snapshot.revealed_secrets;
  return {
    ...snapshot,
    public: publicCounts,
    revealed_secrets: revealed,
    marks: active?.marks ?? previous.marks,
    score: previous.score,
    geishas: previous.geishas,
    highlighted_geisha: active?.highlighted ?? null,
  };
};

const startPresentation = (
  snapshot: PlaySnapshot,
  previous: PlaySnapshot,
  setPresent: SetPresent,
  setPresentedRound: Dispatch<SetStateAction<number | null>>
): Timer[] => {
  const { round } = snapshot;
  const presenting = hasSecrets(snapshot);
  setPresent({ round, marks: [...previous.marks], highlighted: null, secretStage: presenting ? "hidden" : "placed" });
  const baseDelay = secretBaseMs(presenting);
  const timers = [
    ...buildSecretTimeline(round, presenting, setPresent),
    ...buildTimeline({ round, oldMarks: previous.marks, newMarks: snapshot.marks, baseDelay, setPresent }),
  ];
  const totalMs = baseDelay + tokenElapsedMs(previous.marks, snapshot.marks);
  timers.push(
    setTimeout(() => {
      setPresentedRound(round);
    }, totalMs)
  );
  return timers;
};

const usePreviousSnapshot = (snapshot: PlaySnapshot | null): PlaySnapshot | null => {
  const [previous, setPrevious] = useState<PlaySnapshot | null>(null);
  useEffect(() => {
    if (snapshot !== null && snapshot.phase !== "round_end" && snapshot.phase !== "game_over") {
      setPrevious(snapshot);
    }
  }, [snapshot]);
  return previous;
};

interface TimelineHook {
  canPresent: boolean;
  snapshot: PlaySnapshot | null;
  previous: PlaySnapshot | null;
  setPresent: SetPresent;
  setPresentedRound: Dispatch<SetStateAction<number | null>>;
}

const usePresentationTimers = ({
  canPresent,
  snapshot,
  previous,
  setPresent,
  setPresentedRound,
}: TimelineHook): void => {
  useEffect(() => {
    let timers: Timer[] = [];
    if (canPresent && snapshot !== null && previous !== null) {
      timers = startPresentation(snapshot, previous, setPresent, setPresentedRound);
    }
    return () => {
      for (const timer of timers) {
        clearTimeout(timer);
      }
    };
  }, [canPresent, snapshot, previous, setPresent, setPresentedRound]);
};

const isEndPhase = (snapshot: PlaySnapshot | null): boolean =>
  snapshot !== null && (snapshot.phase === "round_end" || snapshot.phase === "game_over");

const pauseFor = (snapshot: PlaySnapshot | null, previous: PlaySnapshot | null): number =>
  isEndPhase(snapshot) && snapshot !== null && previous !== null && snapshot.round === previous.round
    ? presentationDelay(previous.marks, snapshot.marks, hasSecrets(snapshot))
    : 0;

export const useRoundPresentation = (
  snapshot: PlaySnapshot | null
): { snapshot: PlaySnapshot | null; pauseMs: number } => {
  const [presentedRound, setPresentedRound] = useState<number | null>(null);
  const [present, setPresent] = useState<PresentState | null>(null);
  const previous = usePreviousSnapshot(snapshot);
  const ending = isEndPhase(snapshot);
  const canPresent =
    ending &&
    snapshot !== null &&
    previous !== null &&
    snapshot.round === previous.round &&
    snapshot.round !== presentedRound;
  useEffect(() => {
    if (!ending) {
      setPresentedRound(null);
      setPresent(null);
    }
  }, [ending]);
  usePresentationTimers({ canPresent, snapshot, previous, setPresent, setPresentedRound });
  const pauseMs = pauseFor(snapshot, previous);
  if (!canPresent || snapshot === null || previous === null) {
    return { snapshot, pauseMs };
  }
  return { snapshot: displaySnapshot(snapshot, previous, present), pauseMs };
};
