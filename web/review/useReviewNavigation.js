import { useEffect } from "react";

function useClampedStep(query, index, length) {
  useEffect(() => {
    if (length && query.step !== index + 1) {
      query.setStep(index + 1, { history: "replace" });
    }
  }, [length, query.step, index]);
}

function useReviewHotkeys(go, index, length) {
  useEffect(() => {
    function onKey(event) {
      if (event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      if (event.key === "ArrowLeft") {
        go(index - 1);
      }
      if (event.key === "ArrowRight") {
        go(index + 1);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [index, length]);
}

export function useStepNavigation(query, length, index) {
  function go(nextIndex) {
    if (nextIndex < 0 || nextIndex >= length) {
      return;
    }
    query.setStep(nextIndex + 1, { history: "push" });
    query.setMode(null, { history: "replace" });
  }
  useClampedStep(query, index, length);
  useReviewHotkeys(go, index, length);
  return go;
}
