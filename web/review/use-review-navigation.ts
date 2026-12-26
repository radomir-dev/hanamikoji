import { useEffect } from "react";

const useClampedStep = (query, index, length) => {
  useEffect(() => {
    if (length && query.step !== index + 1) {
      query.setStep(index + 1, { history: "replace" });
    }
  }, [length, query.step, index]);
};

const useReviewHotkeys = (handleGo, index, length) => {
  useEffect(() => {
    const onKey = (event) => {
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
    return () => document.removeEventListener("keydown", onKey);
  }, [index, length]);
};

export const useStepNavigation = (query, length, index) => {
  const handleGo = (nextIndex) => {
    if (nextIndex < 0 || nextIndex >= length) {
      return;
    }
    query.setStep(nextIndex + 1, { history: "push" });
    query.setMode(null, { history: "replace" });
  };
  useClampedStep(query, index, length);
  useReviewHotkeys(handleGo, index, length);
  return handleGo;
};
