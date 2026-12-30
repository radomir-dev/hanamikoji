import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import type { SlotRect } from "./play-slot-context.ts";

const useMeasureOnResize = (tableRef: { current: HTMLElement | null }, measure: () => void) => {
  useEffect(() => {
    const observer = new ResizeObserver(() => {
      measure();
    });
    if (tableRef.current) {
      observer.observe(tableRef.current);
    }
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [tableRef, measure]);
};

export const useSlotLayout = () => {
  const tableRef = useRef<HTMLElement | null>(null);
  const slotEls = useRef(new Map<string, HTMLElement>());
  const [rects, setRects] = useState<Record<string, SlotRect>>({});
  const registerSlot = useCallback((id: string, el: HTMLElement | null) => {
    if (el === null) {
      slotEls.current.delete(id);
    } else {
      slotEls.current.set(id, el);
    }
  }, []);
  const measure = useCallback(() => {
    const table = tableRef.current;
    if (table === null) {
      return;
    }
    const base = table.getBoundingClientRect();
    const next: Record<string, SlotRect> = {};
    for (const [id, el] of slotEls.current) {
      const rect = el.getBoundingClientRect();
      next[id] = { x: rect.left - base.left, y: rect.top - base.top, w: rect.width, h: rect.height };
    }
    setRects((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  }, []);
  useLayoutEffect(() => {
    measure();
  });
  useMeasureOnResize(tableRef, measure);
  return { tableRef, registerSlot, rects };
};
