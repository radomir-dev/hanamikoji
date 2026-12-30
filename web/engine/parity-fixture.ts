import { readFileSync } from "node:fs";
import path from "node:path";

export type MoveFixture = { seat: number; action: unknown } | { seat: number; choice: unknown };

export interface CheckpointFixture {
  after: number;
  views: unknown[];
  actions: unknown;
  choices: unknown;
}

export interface GameFixture {
  seed: number;
  max_rounds: number;
  moves: MoveFixture[];
  checkpoints: CheckpointFixture[];
  final: {
    winner: number;
    round: number;
    score: number[];
    geishas: number[];
    marks: number[];
  };
}

export interface SampleFixture {
  name: string;
  rng_seed: number;
  source: { seed: number; max_rounds: number; moves: MoveFixture[] };
  hero: number;
  expected: Record<string, unknown>;
}

export interface ParityFixture {
  games: GameFixture[];
  samples: SampleFixture[];
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const isNumberArray = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every((item) => typeof item === "number");

const isMove = (value: unknown): value is MoveFixture => {
  if (!isRecord(value) || typeof value.seat !== "number") {
    return false;
  }
  const hasAction = "action" in value;
  const hasChoice = "choice" in value;
  return hasAction !== hasChoice;
};

const isCheckpoint = (value: unknown): value is CheckpointFixture =>
  isRecord(value) &&
  typeof value.after === "number" &&
  Array.isArray(value.views) &&
  value.views.length === 2 &&
  "actions" in value &&
  "choices" in value;

const isSource = (value: unknown): value is SampleFixture["source"] => {
  if (!isRecord(value) || typeof value.seed !== "number" || typeof value.max_rounds !== "number") {
    return false;
  }
  return Array.isArray(value.moves) && value.moves.every(isMove);
};

const isFinal = (value: unknown): boolean =>
  isRecord(value) &&
  typeof value.winner === "number" &&
  typeof value.round === "number" &&
  isNumberArray(value.score) &&
  isNumberArray(value.geishas) &&
  isNumberArray(value.marks);

const isGame = (value: unknown): value is GameFixture => {
  if (!isRecord(value) || typeof value.seed !== "number" || typeof value.max_rounds !== "number") {
    return false;
  }
  if (!Array.isArray(value.moves) || !value.moves.every(isMove)) {
    return false;
  }
  if (!Array.isArray(value.checkpoints) || !value.checkpoints.every(isCheckpoint)) {
    return false;
  }
  return isFinal(value.final);
};

const isSample = (value: unknown): value is SampleFixture =>
  isRecord(value) &&
  typeof value.name === "string" &&
  typeof value.rng_seed === "number" &&
  typeof value.hero === "number" &&
  isSource(value.source) &&
  isRecord(value.expected);

export const loadParityFixture = (): ParityFixture => {
  const raw: unknown = JSON.parse(
    readFileSync(path.join(import.meta.dirname, "../../tests/fixtures/engine-parity.json"), "utf-8")
  );
  if (!isRecord(raw) || !Array.isArray(raw.games) || !Array.isArray(raw.samples)) {
    throw new Error("invalid engine parity fixture");
  }
  const games: GameFixture[] = [];
  for (const item of raw.games) {
    if (!isGame(item)) {
      throw new Error("invalid game fixture");
    }
    games.push(item);
  }
  const samples: SampleFixture[] = [];
  for (const item of raw.samples) {
    if (!isSample(item)) {
      throw new Error("invalid sample fixture");
    }
    samples.push(item);
  }
  return { games, samples };
};
