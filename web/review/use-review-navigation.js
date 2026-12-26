import { useEffect } from "react";

const useClampedStep = (query, index, length) => {
  useEffect(() => {
    if (length && query.step !== index + 1) {
      query.setStep(index + 1, { history: "replace" });
    }
  }, [length, query.step, index]);
};

const useReviewHotkeys = (go, index, length) => {
  useEffect(() => {
    const onKey = (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      if (event.key === "ArrowLeft") {
        go(index - 1);
      }
      if (event.key === "ArrowRight") {
        go(index + 1);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [index, length]);
};

export const useStepNavigation = (query, length, index) => {
  const go = (nextIndex) => {
    if (nextIndex < 0 || nextIndex >= length) {
      return;
    }
    query.setStep(nextIndex + 1, { history: "push" });
    query.setMode(null, { history: "replace" });
  };
  useClampedStep(query, index, length);
  useReviewHotkeys(go, index, length);
  return go;
};
