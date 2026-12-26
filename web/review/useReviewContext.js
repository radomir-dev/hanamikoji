import { useMemo } from "react";

import { describeStep } from "./labels.js";
import { defaultMode, namesFor, project } from "./model.js";
import { useStepNavigation } from "./useReviewNavigation.js";

function selectionFor(data, view) {
  const valid = view && (view === "truth" || data.players.some((player) => player.id === view));
  return valid ? view : data.hero;
}

function resolveMode(modeParam, step) {
  if (modeParam === "before" || modeParam === "after") {
    return modeParam;
  }
  return step ? defaultMode(step) : "after";
}

function appliedModeFor(modeParam, step) {
  const mode = resolveMode(modeParam, step);
  return mode === "before" && step.before ? "before" : "after";
}

function seatIndexFor(data, playerId) {
  if (!playerId) {
    return -1;
  }
  return data.players.findIndex((player) => player.id === playerId);
}

export function useReviewContext(data, query) {
  const names = useMemo(() => namesFor(data), [data]);
  const steps = data.steps || [];
  const index = steps.length ? Math.min(Math.max(query.step - 1, 0), steps.length - 1) : 0;
  const step = steps[index];
  const selection = selectionFor(data, query.view);
  const appliedMode = appliedModeFor(query.mode, step);
  const go = useStepNavigation(query, steps.length, index);
  const heroSeat = seatIndexFor(data, data.hero);
  const activeSeat = seatIndexFor(data, step.actor);
  return {
    names,
    steps,
    index,
    total: steps.length,
    step,
    selection,
    appliedMode,
    heroSeat,
    opponentSeat: 1 - heroSeat,
    activeSeat,
    projected: project(step, appliedMode, selection, data),
    description: describeStep(step, selection, data, names),
    go,
    previous: () => go(index - 1),
    next: () => go(index + 1),
  };
}
