import { isResponseCode, moveKey, moveKind } from "./buaa-montecarlo-moves.ts";
import type { Candidate } from "./buaa-montecarlo-types.ts";

const compareByKey = (left: Candidate, right: Candidate): number => {
  if (left.key === right.key) {
    return 0;
  }
  return left.key < right.key ? -1 : 1;
};

export const buildCandidates = (codes: readonly number[]): Candidate[] =>
  codes.map((code) => ({ code, key: moveKey(code), sum: 0, visits: 0 })).toSorted(compareByKey);

const isBetter = (left: Candidate, right: Candidate): boolean => {
  const leftTotal = left.sum * right.visits;
  const rightTotal = right.sum * left.visits;
  if (leftTotal !== rightTotal) {
    return leftTotal > rightTotal;
  }
  return left.key < right.key;
};

export const bestCandidate = (candidates: readonly Candidate[]): Candidate | undefined => {
  let best: Candidate | undefined;
  for (const candidate of candidates) {
    if (best === undefined || isBetter(candidate, best)) {
      best = candidate;
    }
  }
  return best;
};

const rankCandidates = (candidates: readonly Candidate[]): Candidate[] =>
  [...candidates].toSorted((left, right) => {
    if (isBetter(left, right)) {
      return -1;
    }
    if (isBetter(right, left)) {
      return 1;
    }
    return 0;
  });

const candidateKind = (code: number): number => {
  if (isResponseCode(code)) {
    return 4;
  }
  return moveKind(code);
};

export const keepCount = (length: number): number => {
  if (length >= 96) {
    return 24;
  }
  if (length >= 48) {
    return 18;
  }
  return 12;
};

const addFirstByKind = (sorted: readonly Candidate[], kept: Candidate[], chosen: Set<number>): void => {
  const kinds = new Set<number>();
  for (const candidate of sorted) {
    const kind = candidateKind(candidate.code);
    if (kinds.has(kind)) {
      continue;
    }
    kinds.add(kind);
    chosen.add(candidate.code);
    kept.push(candidate);
  }
};

const fillRemaining = (sorted: readonly Candidate[], kept: Candidate[], chosen: Set<number>, keep: number): void => {
  for (const candidate of sorted) {
    if (chosen.has(candidate.code)) {
      continue;
    }
    chosen.add(candidate.code);
    kept.push(candidate);
    if (kept.length >= keep) {
      return;
    }
  }
};

const selectDiverse = (sorted: readonly Candidate[], keep: number): Candidate[] => {
  const chosen = new Set<number>();
  const kept: Candidate[] = [];
  addFirstByKind(sorted, kept, chosen);
  fillRemaining(sorted, kept, chosen, keep);
  return kept.slice(0, keep);
};

export const pruneCandidates = (candidates: readonly Candidate[], keep: number): Candidate[] => {
  const sorted = rankCandidates(candidates);
  if (sorted.length <= keep) {
    return [...sorted];
  }
  return selectDiverse(sorted, keep);
};
