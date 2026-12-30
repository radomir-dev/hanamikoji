import { readFileSync } from "node:fs";
import path from "node:path";

import { seatOf } from "../engine/types.ts";
import type { Action, Offer, Seat } from "../engine/types.ts";
import { parseAction } from "../engine/validation.ts";

export type ReplayMove = { seat: Seat; action: unknown } | { seat: Seat; choice: unknown };

export interface FeatureEntry {
  seed: number;
  moves: ReplayMove[];
  seat: Seat;
  features: number[];
  prediction: number;
}

export interface RolloutEntry {
  seed: number;
  moves: ReplayMove[];
  seat: Seat;
  offer: Offer | null;
  choose: boolean;
  candidates: (Action | number)[];
  rngSeed: number;
  values: number[];
}

export interface ValueFixture {
  entries: FeatureEntry[];
  rollouts: RolloutEntry[];
}

const FIXTURE_FILE = path.join(import.meta.dirname, "../../tests/fixtures/value-pimc-parity.json");

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isNumberList = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every((item) => typeof item === "number");

const numberField = (record: Record<string, unknown>, key: string): number => {
  const value = record[key];
  if (typeof value !== "number") {
    throw new TypeError(`invalid fixture field ${key}`);
  }
  return value;
};

const parseSeat = (value: unknown): Seat => {
  if (typeof value !== "number") {
    throw new TypeError("invalid fixture seat");
  }
  return seatOf(value);
};

const parseMove = (value: unknown): ReplayMove => {
  if (!isRecord(value)) {
    throw new Error("invalid fixture move");
  }
  const seat = parseSeat(value.seat);
  if ("action" in value) {
    return { seat, action: value.action };
  }
  if ("choice" in value) {
    return { seat, choice: value.choice };
  }
  throw new Error("invalid fixture move");
};

const parseMoveList = (value: unknown): ReplayMove[] => {
  if (!Array.isArray(value)) {
    throw new TypeError("invalid fixture moves");
  }
  return value.map((item) => parseMove(item));
};

const parseGroups = (value: unknown): [number[], number[]] => {
  if (!Array.isArray(value) || value.length !== 2) {
    throw new Error("invalid fixture groups");
  }
  const left: unknown = value[0];
  const right: unknown = value[1];
  if (!isNumberList(left) || !isNumberList(right)) {
    throw new Error("invalid fixture groups");
  }
  return [[...left], [...right]];
};

const parseOffer = (value: unknown): Offer | null => {
  if (value === null) {
    return null;
  }
  if (!isRecord(value)) {
    throw new Error("invalid fixture offer");
  }
  if (value.kind === "gift") {
    if (!isNumberList(value.cards)) {
      throw new Error("invalid fixture gift offer");
    }
    return { kind: "gift", cards: [...value.cards] };
  }
  if (value.kind === "competition") {
    return { kind: "competition", groups: parseGroups(value.groups) };
  }
  throw new Error("invalid fixture offer");
};

const parseCandidate = (value: unknown): Action | number => {
  if (typeof value === "number") {
    return value;
  }
  return parseAction(value);
};

const parseFeature = (value: unknown): FeatureEntry => {
  if (!isRecord(value) || !isNumberList(value.features)) {
    throw new Error("invalid feature fixture entry");
  }
  return {
    seed: numberField(value, "seed"),
    moves: parseMoveList(value.moves),
    seat: parseSeat(value.seat),
    features: [...value.features],
    prediction: numberField(value, "prediction"),
  };
};

const parseRollout = (value: unknown): RolloutEntry => {
  if (!isRecord(value) || !Array.isArray(value.candidates) || !isNumberList(value.values)) {
    throw new Error("invalid rollout fixture entry");
  }
  return {
    seed: numberField(value, "seed"),
    moves: parseMoveList(value.moves),
    seat: parseSeat(value.seat),
    offer: parseOffer(value.offer),
    choose: value.choose === true,
    candidates: value.candidates.map((item) => parseCandidate(item)),
    rngSeed: numberField(value, "rng_seed"),
    values: [...value.values],
  };
};

export const loadValueFixture = (): ValueFixture => {
  const raw: unknown = JSON.parse(readFileSync(FIXTURE_FILE, "utf-8"));
  if (!isRecord(raw) || !Array.isArray(raw.entries) || !Array.isArray(raw.rollouts)) {
    throw new Error("invalid value parity fixture");
  }
  return {
    entries: raw.entries.map((item) => parseFeature(item)),
    rollouts: raw.rollouts.map((item) => parseRollout(item)),
  };
};
