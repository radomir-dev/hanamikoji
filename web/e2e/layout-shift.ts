import path from "node:path";

import type { Page } from "@playwright/test";

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ShiftSource {
  node: string;
  previousRect: Rect | null;
  currentRect: Rect | null;
}

export interface ShiftEntry {
  value: number;
  hadRecentInput: boolean;
  startTime: number;
  sources: ShiftSource[];
}

declare global {
  interface Window {
    __readLayoutShifts?: () => ShiftEntry[];
    __clearLayoutShifts?: () => void;
  }
}

const pageScript = path.resolve(import.meta.dirname, "layout-shift-page.js");

export const installLayoutShiftObserver = async (page: Page): Promise<void> => {
  await page.addInitScript({ path: pageScript });
};

export const clearShifts = async (page: Page): Promise<void> => {
  await page.evaluate(() => {
    window.__clearLayoutShifts?.();
  });
};

export const readShifts = async (page: Page): Promise<ShiftEntry[]> =>
  await page.evaluate(() => window.__readLayoutShifts?.() ?? []);

export const settlePage = async (page: Page): Promise<void> => {
  await page.waitForFunction(() => document.fonts.status === "loaded", undefined, { timeout: 2000 }).catch(() => null);
  await page.waitForTimeout(300);
};

export const sessionCls = (entries: readonly ShiftEntry[]): number => {
  let max = 0;
  let current = 0;
  let windowStart = 0;
  let last = 0;
  for (const entry of entries) {
    const expired = current > 0 && (entry.startTime - last >= 1000 || entry.startTime - windowStart >= 5000);
    if (expired) {
      current = 0;
    }
    if (current === 0) {
      windowStart = entry.startTime;
    }
    current += entry.value;
    last = entry.startTime;
    max = Math.max(max, current);
  }
  return max;
};
