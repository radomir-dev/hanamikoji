import { test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { clearShifts, readShifts, sessionCls, settlePage } from "./layout-shift.ts";
import type { ShiftEntry, ShiftSource } from "./layout-shift.ts";

export interface Budget {
  cls?: number;
  input?: number;
}

export interface Measurement {
  scenario: string;
  step: string;
  cls: number;
  input: number;
  budgetCls: number;
  budgetInput: number;
  sources: ShiftSource[];
}

const DEFAULT_CLS = 0.01;
const DEFAULT_INPUT = 0.001;

const sourcesOf = (entries: readonly ShiftEntry[]): ShiftSource[] => {
  const seen = new Set<string>();
  const sources: ShiftSource[] = [];
  for (const entry of entries) {
    if (entry.value < 0.0001) {
      continue;
    }
    for (const source of entry.sources) {
      const key = JSON.stringify(source);
      if (!seen.has(key)) {
        seen.add(key);
        sources.push(source);
      }
    }
  }
  return sources.slice(0, 8);
};

const summarize = (scenario: string, step: string, entries: readonly ShiftEntry[], budget: Budget): Measurement => ({
  scenario,
  step,
  cls: sessionCls(entries.filter((entry) => !entry.hadRecentInput)),
  input: sessionCls(entries.filter((entry) => entry.hadRecentInput)),
  budgetCls: budget.cls ?? DEFAULT_CLS,
  budgetInput: budget.input ?? DEFAULT_INPUT,
  sources: sourcesOf(entries),
});

const isViolation = (measurement: Measurement): boolean =>
  measurement.cls > measurement.budgetCls || measurement.input > measurement.budgetInput;

const annotate = (measurement: Measurement): void => {
  const row = [
    measurement.scenario,
    measurement.step,
    measurement.cls.toFixed(4),
    measurement.input.toFixed(4),
    `${measurement.budgetCls}/${measurement.budgetInput}`,
  ].join("\t");
  test.info().annotations.push({ type: "cls", description: row });
};

const rectText = (rect: ShiftSource["previousRect"]): string =>
  rect === null
    ? "(none)"
    : `x=${Math.round(rect.x)} y=${Math.round(rect.y)} w=${Math.round(rect.width)} h=${Math.round(rect.height)}`;

const sourceLines = (sources: readonly ShiftSource[]): string[] =>
  sources.map((source) => `      ${source.node} ${rectText(source.previousRect)} -> ${rectText(source.currentRect)}`);

const violationLines = (measurement: Measurement): string[] => [
  `[${measurement.scenario}] ${measurement.step}: cls=${measurement.cls.toFixed(4)} (budget ${measurement.budgetCls}), input=${measurement.input.toFixed(4)} (budget ${measurement.budgetInput})`,
  ...sourceLines(measurement.sources),
];

export type ClsTracker = ReturnType<typeof createClsTracker>;

export const createClsTracker = (page: Page, scenario: string) => {
  const measurements: Measurement[] = [];
  const measure = async (step: string, budget: Budget, action: () => Promise<void>): Promise<void> => {
    await clearShifts(page);
    await action();
    await settlePage(page);
    const measurement = summarize(scenario, step, await readShifts(page), budget);
    measurements.push(measurement);
    annotate(measurement);
  };
  const assertClean = (): void => {
    const failures = measurements.filter(isViolation);
    if (failures.length > 0) {
      throw new Error(`Layout shift budget exceeded:\n${failures.flatMap(violationLines).join("\n")}`);
    }
  };
  return { measure, assertClean };
};
