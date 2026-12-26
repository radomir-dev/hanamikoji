import type { Reporter, TestResult } from "@playwright/test/reporter";

interface Row {
  scenario: string;
  step: string;
  cls: number;
  input: number;
  budget: string;
}

const parseRow = (description: string): Row | null => {
  const [scenario, step, cls, input, budget] = description.split("\t");
  if (
    scenario === undefined ||
    step === undefined ||
    cls === undefined ||
    input === undefined ||
    budget === undefined
  ) {
    return null;
  }
  return { scenario, step, cls: Number(cls), input: Number(input), budget };
};

const collect = (result: TestResult): Row[] => {
  const rows: Row[] = [];
  for (const annotation of result.annotations) {
    if (annotation.type !== "cls" || annotation.description === undefined) {
      continue;
    }
    const row = parseRow(annotation.description);
    if (row !== null) {
      rows.push(row);
    }
  }
  return rows;
};

const violates = (row: Row): boolean => {
  const [clsBudget, inputBudget] = row.budget.split("/").map(Number);
  return clsBudget === undefined || inputBudget === undefined || row.cls > clsBudget || row.input > inputBudget;
};

const formatRow = (row: Row, widths: readonly [number, number]): string => {
  const verdict = violates(row) ? "FAIL" : "ok";
  const scenario = row.scenario.padEnd(widths[0]);
  const step = row.step.padEnd(widths[1]);
  return `  ${scenario}  ${step}  cls=${row.cls.toFixed(4)}  input=${row.input.toFixed(4)}  budget=${row.budget}  ${verdict}`;
};

const formatTable = (rows: readonly Row[]): string => {
  const widths: [number, number] = [
    Math.max(...rows.map((row) => row.scenario.length)),
    Math.max(...rows.map((row) => row.step.length)),
  ];
  const header = `  ${"scenario".padEnd(widths[0])}  ${"step".padEnd(widths[1])}  cls=${"".padEnd(6)}  input=${"".padEnd(8)}  budget`;
  return ["", "Layout shift summary:", header, ...rows.map((row) => formatRow(row, widths)), ""].join("\n");
};

export default class ClsReporter implements Reporter {
  private readonly rows: Row[] = [];

  onTestEnd(_test: unknown, result: TestResult): void {
    this.rows.push(...collect(result));
  }

  onEnd(): void {
    if (this.rows.length > 0) {
      console.log(formatTable(this.rows));
    }
  }
}
