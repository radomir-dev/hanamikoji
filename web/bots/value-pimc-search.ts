import type { Random } from "../engine/rng.ts";
import { sampleGame } from "../engine/sampling.ts";
import { seatOf } from "../engine/types.ts";
import type { Action, Offer, PlayerView, Seat } from "../engine/types.ts";
import { envInt } from "./value-pimc-env.ts";
import { defaultNetwork } from "./value-pimc-model.ts";
import type { Network } from "./value-pimc-model.ts";
import { candidateValue } from "./value-pimc-rollout.ts";
import type { RolloutContext } from "./value-pimc-rollout.ts";

const TIME_MARGIN = 0.15;

export interface SearchOptions<T extends Action | number> {
  state: PlayerView;
  offer: Offer | null;
  candidates: readonly T[];
  choose: boolean;
  budget: number;
  rng: Random;
  network?: Network;
  now?: () => number;
}

interface SearchRun {
  state: PlayerView;
  offer: Offer | null;
  candidates: readonly (Action | number)[];
  choose: boolean;
  hero: Seat;
  network: Network;
  rng: Random;
  deadline: number;
  now: () => number;
}

interface Tally {
  totals: number[];
  counts: number[];
  active: number[];
}

const meanValue = (totals: readonly number[], counts: readonly number[], index: number): number =>
  (counts[index] ?? 0) > 0 ? (totals[index] ?? 0) / (counts[index] ?? 1) : -1;

const rankedIndices = (totals: readonly number[], counts: readonly number[]): number[] => {
  const indices: number[] = [];
  for (let index = 0; index < counts.length; index += 1) {
    if ((counts[index] ?? 0) > 0) {
      indices.push(index);
    }
  }
  return indices.toSorted((left, right) => meanValue(totals, counts, right) - meanValue(totals, counts, left));
};

const candidateKind = (candidate: Action | number): string =>
  typeof candidate === "number" ? "offer" : candidate.action;

const addKindChoices = (run: SearchRun, ranked: readonly number[], chosen: number[]): void => {
  const kinds = new Set<string>();
  for (const index of ranked) {
    const candidate = run.candidates[index];
    if (candidate === undefined) {
      continue;
    }
    const kind = candidateKind(candidate);
    if (!kinds.has(kind)) {
      kinds.add(kind);
      chosen.push(index);
    }
  }
};

const keepFromRanking = (run: SearchRun, tally: Tally, keep: number): number[] => {
  const ranked = rankedIndices(tally.totals, tally.counts);
  const chosen: number[] = [];
  addKindChoices(run, ranked, chosen);
  for (const index of ranked) {
    if (chosen.length >= keep) {
      break;
    }
    if (!chosen.includes(index)) {
      chosen.push(index);
    }
  }
  return chosen.slice(0, keep);
};

const sampleIteration = (run: SearchRun, tally: Tally): void => {
  const world = sampleGame(run.state, run.offer, run.rng);
  const context: RolloutContext = {
    hero: run.hero,
    network: run.network,
    endRound: world.round,
    rng: run.rng,
  };
  for (const index of tally.active) {
    const candidate = run.candidates[index];
    if (candidate === undefined) {
      continue;
    }
    tally.totals[index] = (tally.totals[index] ?? 0) + candidateValue(world, candidate, run.choose, context);
    tally.counts[index] = (tally.counts[index] ?? 0) + 1;
    if (run.now() >= run.deadline) {
      break;
    }
  }
};

const runSearch = (run: SearchRun): Tally => {
  const tally: Tally = {
    totals: run.candidates.map(() => 0),
    counts: run.candidates.map(() => 0),
    active: run.candidates.map((_, index) => index),
  };
  let samples = 0;
  while (run.now() < run.deadline) {
    sampleIteration(run, tally);
    samples += 1;
    const keep = envInt("VB_PRUNE", 0);
    if (keep > 0 && samples === 8 && tally.active.length > keep) {
      tally.active = keepFromRanking(run, tally, keep);
    }
  }
  return tally;
};

const pickIndex = (tally: Tally): number | undefined => {
  const active = new Set(tally.active);
  return rankedIndices(tally.totals, tally.counts).find((index) => active.has(index));
};

const buildRun = <T extends Action | number>(
  options: SearchOptions<T>,
  now: () => number,
  deadline: number
): SearchRun => ({
  state: options.state,
  offer: options.offer,
  candidates: options.candidates,
  choose: options.choose,
  hero: seatOf(options.state.player),
  network: options.network ?? defaultNetwork(),
  rng: options.rng,
  deadline,
  now,
});

export const search = <T extends Action | number>(options: SearchOptions<T>): T => {
  const [single] = options.candidates;
  if (single === undefined) {
    throw new Error("no candidates");
  }
  if (options.candidates.length === 1) {
    return single;
  }
  const now = options.now ?? (() => performance.now());
  const margin = Math.min(TIME_MARGIN, options.budget * 0.1);
  const deadline = now() + Math.max(0, options.budget - margin) * 1000;
  const run = buildRun(options, now, deadline);
  const chosen = pickIndex(runSearch(run));
  if (chosen === undefined) {
    return single;
  }
  return options.candidates[chosen] ?? single;
};
