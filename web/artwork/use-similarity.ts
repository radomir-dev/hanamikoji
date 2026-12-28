import { useEffect, useState } from "react";
import type { RefObject } from "react";

import type { ArtItem } from "./catalog.tsx";
import { loadReference, rasterize } from "./raster.ts";
import { similarity } from "./similarity.ts";

const COMPARE_WIDTH = 96;

const parseAspect = (aspect: string): number => {
  const [width, height] = aspect.split("/").map(Number);
  return (width ?? 1) / (height ?? 1);
};

const compare = async (reference: string, element: HTMLElement, aspect: string): Promise<number | null> => {
  const height = Math.round(COMPARE_WIDTH / parseAspect(aspect));
  try {
    const [source, rendered] = await Promise.all([
      loadReference(reference, COMPARE_WIDTH, height),
      rasterize(element, COMPARE_WIDTH, height),
    ]);
    return similarity(source, rendered);
  } catch {
    return null;
  }
};

const DEBOUNCE_MS = 150;

const watch = (element: HTMLElement, run: () => void): (() => void) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const observer = new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(run, DEBOUNCE_MS);
  });
  observer.observe(element, { subtree: true, childList: true, attributes: true, characterData: true });
  run();
  return () => {
    clearTimeout(timer);
    observer.disconnect();
  };
};

export const useSimilarity = (item: ArtItem, host: RefObject<HTMLElement | null>): number | null => {
  const [score, setScore] = useState<number | null>(null);
  const { render, reference, aspect } = item;

  useEffect(() => {
    const element = host.current;
    let cancelled = false;
    const stop =
      render === undefined || reference === undefined || element === null
        ? undefined
        : watch(element, () => {
            void compare(reference, element, aspect).then((value) => {
              if (!cancelled) {
                setScore(value);
              }
              return value;
            });
          });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [render, reference, aspect, host]);

  return render === undefined ? 0 : score;
};
