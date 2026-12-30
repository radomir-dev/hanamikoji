import { useEffect, useState } from "react";
import type { Dispatch, SetStateAction } from "react";

import type { PlaySnapshot } from "./types.ts";

const HIGHLIGHT_MS = 1000;
const MOVE_MS = 500;
const TAIL_HOLD_MS = 1000;
const GEISHA_COUNT = 7;

interface PresentState {
  round: number;
  marks: number[];
  highlighted: number | null;
}

type SetPresent = Dispatch<SetStateAction<PresentState | null>>;

const changedCount = (oldMarks: number[], newMarks: number[]): number =>
  oldMarks.reduce((count, mark, index) => count + (mark === newMarks[index] ? 0 : 1), 0);

const presentationDelay = (oldMarks: number[], newMarks: number[]): number =>
  GEISHA_COUNT * HIGHLIGHT_MS + changedCount(oldMarks, newMarks) * MOVE_MS + TAIL_HOLD_MS;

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

const buildTimeline = (round: number, oldMarks: number[], newMarks: number[], setPresent: SetPresent) => {
  const timers: ReturnType<typeof setTimeout>[] = [];
  let elapsed = 0;
  for (let geisha = 0; geisha < GEISHA_COUNT; geisha += 1) {
    if (geisha > 0) {
      timers.push(
        setTimeout(() => {
          setHighlighted(setPresent, round, geisha);
        }, elapsed)
      );
    }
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
  return { timers, totalMs: elapsed };
};

const displaySnapshot = (
  snapshot: PlaySnapshot,
  previous: PlaySnapshot,
  present: PresentState | null
): PlaySnapshot => {
  const active = present?.round === snapshot.round ? present : null;
  return {
    ...snapshot,
    marks: active?.marks ?? previous.marks,
    score: previous.score,
    geishas: previous.geishas,
    highlighted_geisha: active?.highlighted ?? 0,
  };
};

const startPresentation = (
  snapshot: PlaySnapshot,
  previous: PlaySnapshot,
  setPresent: SetPresent,
  setPresentedRound: Dispatch<SetStateAction<number | null>>
): ReturnType<typeof setTimeout>[] => {
  const { round } = snapshot;
  setPresent({ round, marks: [...previous.marks], highlighted: 0 });
  const { timers, totalMs } = buildTimeline(round, previous.marks, snapshot.marks, setPresent);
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
    if (snapshot !== null && snapshot.phase !== "round_end") {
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
    let timers: ReturnType<typeof setTimeout>[] = [];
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

const pauseFor = (isRoundEnd: boolean, snapshot: PlaySnapshot | null, previous: PlaySnapshot | null): number =>
  isRoundEnd && snapshot !== null && previous !== null ? presentationDelay(previous.marks, snapshot.marks) : 0;

export const useRoundPresentation = (
  snapshot: PlaySnapshot | null
): { snapshot: PlaySnapshot | null; pauseMs: number } => {
  const [presentedRound, setPresentedRound] = useState<number | null>(null);
  const [present, setPresent] = useState<PresentState | null>(null);
  const previous = usePreviousSnapshot(snapshot);
  const isRoundEnd = snapshot !== null && snapshot.phase === "round_end";
  const canPresent = isRoundEnd && snapshot !== null && previous !== null && snapshot.round !== presentedRound;
  usePresentationTimers({ canPresent, snapshot, previous, setPresent, setPresentedRound });
  const pauseMs = pauseFor(isRoundEnd, snapshot, previous);
  if (!canPresent || snapshot === null || previous === null) {
    return { snapshot, pauseMs };
  }
  return { snapshot: displaySnapshot(snapshot, previous, present), pauseMs };
};
