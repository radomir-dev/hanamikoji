import { useEffect, useState } from "react";

const QUERY = "(max-width: 380px), (max-height: 680px)";

const matches = (): boolean => typeof window !== "undefined" && window.matchMedia(QUERY).matches;

export const useSimplifiedCards = (): boolean => {
  const [simplified, setSimplified] = useState(matches);
  useEffect(() => {
    const media = window.matchMedia(QUERY);
    const onChange = (): void => {
      setSimplified(media.matches);
    };
    media.addEventListener("change", onChange);
    return () => {
      media.removeEventListener("change", onChange);
    };
  }, []);
  return simplified;
};
