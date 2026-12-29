import { useMemo } from "react";

import { useT } from "@/lib/i18n/use-t.ts";

import { describeStep } from "./labels.ts";
import { OPEN_VIEW, defaultMode, namesFor, project } from "./model.ts";
import type { Mode, Projection, ReviewData, Selection, Step, StepDescription } from "./types.ts";
import { useStepNavigation } from "./use-review-navigation.ts";
import type { ReviewQuery } from "./use-review-query.ts";

export interface ReviewContext {
  names: Record<string, string>;
  steps: Step[];
  index: number;
  total: number;
  step: Step;
  selection: Selection;
  appliedMode: Mode;
  heroSeat: number;
  opponentSeat: number;
  activeSeat: number;
  projected: Projection;
  description: StepDescription;
  handleGo: (nextIndex: number) => void;
  handlePrevious: () => void;
  handleNext: () => void;
}

const selectionFor = (data: ReviewData, view: string | null): Selection => {
  if (view === OPEN_VIEW) {
    return OPEN_VIEW;
  }
  if (view === null || view === "") {
    return data.hero;
  }
  const valid = data.players.some((player) => player.id === view);
  return valid ? view : data.hero;
};

const resolveMode = (modeParam: string | null, step: Step): Mode => {
  if (modeParam === "before" || modeParam === "after") {
    return modeParam;
  }
  return defaultMode(step);
};

const appliedModeFor = (modeParam: string | null, step: Step): Mode => {
  const mode = resolveMode(modeParam, step);
  return mode === "before" && step.before ? "before" : "after";
};

const seatIndexFor = (data: ReviewData, playerId: string | null): number => {
  if (playerId === null || playerId === "") {
    return -1;
  }
  return data.players.findIndex((player) => player.id === playerId);
};

const requireStep = (steps: Step[], index: number, t: (key: "review.context.noSteps") => string): Step => {
  const step = steps[index];
  if (!step) {
    throw new Error(t("review.context.noSteps"));
  }
  return step;
};

const navigationFor = (handleGo: (nextIndex: number) => void, index: number) => ({
  handlePrevious: (): void => {
    handleGo(index - 1);
  },
  handleNext: (): void => {
    handleGo(index + 1);
  },
});

export const useReviewContext = (data: ReviewData, query: ReviewQuery): ReviewContext => {
  const t = useT();
  const names = useMemo(() => namesFor(data), [data]);
  const { steps } = data;
  const index = steps.length ? Math.min(Math.max(query.step - 1, 0), steps.length - 1) : 0;
  const handleGo = useStepNavigation(query, steps.length, index);
  const step = requireStep(steps, index, t);
  const selection = selectionFor(data, query.view);
  const appliedMode = appliedModeFor(query.mode, step);
  const heroSeat = seatIndexFor(data, data.hero);
  const activeSeat = seatIndexFor(data, step.actor);
  const { handlePrevious, handleNext } = navigationFor(handleGo, index);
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
    description: describeStep({ step, selection, data, names, t }),
    handleGo,
    handlePrevious,
    handleNext,
  };
};
