import type { Seat } from "../engine/types.ts";
import { bestCandidate, buildCandidates, keepCount, pruneCandidates } from "./buaa-montecarlo-candidates.ts";
import { isResponseCode } from "./buaa-montecarlo-moves.ts";
import { hashFields, mixSeed, Rng } from "./buaa-montecarlo-prng.ts";
import { runRollout } from "./buaa-montecarlo-rollout.ts";
import { stateFields } from "./buaa-montecarlo-state.ts";
import type { BotState, Candidate, World } from "./buaa-montecarlo-types.ts";
import { applyNormal, applyResponse, cloneWorld, sampleWorld } from "./buaa-montecarlo-world.ts";

const DEFAULT_BUDGET_MS = 1800;
const WARMUP_MIN_CANDIDATES = 96;
const WARMUP_SAMPLES = 10;
const PRUNE_MIN_SAMPLES = 8;
const WORLD_SEED_SALT = 0x51_4a_9c_3b_7e_2f_10_d5n;
const ROLLOUT_SEED_SALT = 0xc3_7d_22_8a_91_4b_60_f1n;

export interface SearchOptions {
  budgetMs?: number;
  maxSamples?: number;
}

export interface SearchResult {
  code: number;
  key: string;
}

interface RunContext {
  state: BotState;
  master: Rng;
  me: Seat;
  deadline: number;
  maxSamples: number;
  samples: number;
  lastDuration: number;
}

const canSample = (context: RunContext): boolean => {
  if (context.samples >= context.maxSamples) {
    return false;
  }
  const now = performance.now();
  return now < context.deadline && now + context.lastDuration <= context.deadline;
};

const applyCandidate = (world: World, code: number, me: Seat): void => {
  if (isResponseCode(code)) {
    applyResponse(world, code);
    return;
  }
  applyNormal(world, me, code);
};

const sampleIteration = (state: BotState, master: Rng, me: Seat, candidates: readonly Candidate[]): void => {
  const iterationSeed = master.next();
  const worldSeed = mixSeed(iterationSeed, WORLD_SEED_SALT);
  const rolloutSeed = mixSeed(iterationSeed, ROLLOUT_SEED_SALT);
  const baseWorld = sampleWorld(state, worldSeed);
  for (const candidate of candidates) {
    const world = cloneWorld(baseWorld);
    applyCandidate(world, candidate.code, me);
    candidate.sum += runRollout(world, rolloutSeed, me);
    candidate.visits += 1;
  }
};

const sampleOnce = (context: RunContext, candidates: readonly Candidate[]): void => {
  const start = performance.now();
  sampleIteration(context.state, context.master, context.me, candidates);
  context.lastDuration = performance.now() - start;
  context.samples += 1;
};

const runWarmup = (context: RunContext, candidates: Candidate[]): Candidate[] => {
  let warmup = 0;
  while (warmup < WARMUP_SAMPLES && canSample(context)) {
    sampleOnce(context, candidates);
    warmup += 1;
  }
  if (warmup < PRUNE_MIN_SAMPLES) {
    return candidates;
  }
  return pruneCandidates(candidates, keepCount(candidates.length));
};

const buildContext = (state: BotState, options: SearchOptions): RunContext => ({
  state,
  master: new Rng(hashFields(stateFields(state))),
  me: state.me,
  deadline: performance.now() + (options.budgetMs ?? DEFAULT_BUDGET_MS),
  maxSamples: options.maxSamples ?? Number.POSITIVE_INFINITY,
  samples: 0,
  lastDuration: 0,
});

const runSamples = (context: RunContext, candidates: Candidate[]): Candidate[] => {
  let retained = candidates;
  if (retained.length >= WARMUP_MIN_CANDIDATES) {
    retained = runWarmup(context, retained);
  }
  while (canSample(context)) {
    sampleOnce(context, retained);
  }
  return retained;
};

export const searchMove = (state: BotState, codes: readonly number[], options: SearchOptions = {}): SearchResult => {
  const candidates = buildCandidates(codes);
  const [first] = candidates;
  if (!first) {
    return { code: 0, key: "" };
  }
  if (candidates.length === 1) {
    return { code: first.code, key: first.key };
  }
  const context = buildContext(state, options);
  const retained = runSamples(context, candidates);
  if (context.samples === 0) {
    return { code: first.code, key: first.key };
  }
  const best = bestCandidate(retained) ?? first;
  return { code: best.code, key: best.key };
};
