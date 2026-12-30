import { useLayoutEffect, useRef } from "react";

import type { SlotRect } from "./play-slot-context.ts";

const previous = new Map<string, { x: number; y: number; w: number; h: number }>();

const same = (a: SlotRect, b: SlotRect): boolean => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;

export const useCardMotion = (id: string, rect: SlotRect | null, animate = true) => {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!rect) {
      return;
    }
    const el = ref.current;
    const old = previous.get(id);
    previous.set(id, rect);
    if (!animate || !el || !old || same(old, rect) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    el.animate(
      [
        { transform: `translate(${old.x}px, ${old.y}px)`, width: `${old.w}px`, height: `${old.h}px` },
        { transform: `translate(${rect.x}px, ${rect.y}px)`, width: `${rect.w}px`, height: `${rect.h}px` },
      ],
      { duration: 300, easing: "cubic-bezier(0.2, 0, 0, 1)" }
    );
  }, [id, rect, animate]);
  return ref;
};
