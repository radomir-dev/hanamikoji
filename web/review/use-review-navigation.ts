import { useEffect } from "react";

import type { ReviewQuery } from "./use-review-query.ts";

const useClampedStep = (query: ReviewQuery, index: number, length: number): void => {
  useEffect(() => {
    if (length && query.step !== index + 1) {
      void query.setStep(index + 1, { history: "replace" });
    }
  }, [length, query.step, index]);
};

const useReviewHotkeys = (handleGo: (nextIndex: number) => void, index: number, length: number): void => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      if (event.key === "ArrowLeft") {
        handleGo(index - 1);
      }
      if (event.key === "ArrowRight") {
        handleGo(index + 1);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
    };
  }, [index, length]);
};

export const useStepNavigation = (query: ReviewQuery, length: number, index: number): ((nextIndex: number) => void) => {
  const handleGo = (nextIndex: number): void => {
    if (nextIndex < 0 || nextIndex >= length) {
      return;
    }
    void query.setStep(nextIndex + 1, { history: "push" });
    void query.setMode(null, { history: "replace" });
  };
  useClampedStep(query, index, length);
  useReviewHotkeys(handleGo, index, length);
  return handleGo;
};
