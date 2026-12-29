import type { Action, ActionName, PlayerView } from "../engine/types.ts";
import { competitionChoice } from "./triw-normal-competition.ts";
import { countCards, expandCounts, pairCounts } from "./triw-normal-counts.ts";
import { idealDiscard, securedDiscard, simulatedDiscard } from "./triw-normal-discard.ts";
import { ownerOf, positionFromView, possessAbsolute } from "./triw-normal-eval.ts";
import type { Position } from "./triw-normal-eval.ts";
import { giftBySimulation, tripleGift } from "./triw-normal-gift.ts";
import { secretChoice } from "./triw-normal-secret.ts";

const pairCandidates = (position: Position, counts: readonly number[]): number[] => {
  const candidates: number[] = [];
  for (let geisha = 0; geisha < counts.length; geisha += 1) {
    if ((counts[geisha] ?? 0) >= 2 && ownerOf(position.view, geisha) !== position.opp) {
      candidates.push(geisha);
    }
  }
  return candidates;
};

const dropRejected = (position: Position, candidates: number[]): void => {
  while (candidates.length >= 2) {
    const [first, second] = candidates;
    if (first === undefined || second === undefined) {
      return;
    }
    const split = pairCounts(first, second);
    const projection = { addMine: split, addOpp: split };
    if (possessAbsolute(position, first, projection) === -1) {
      candidates.shift();
    } else if (possessAbsolute(position, second, projection) === -1) {
      candidates.splice(1, 1);
    } else {
      return;
    }
  }
};

const matchingPairsCompetition = (
  position: Position,
  counts: readonly number[],
  available: ReadonlySet<ActionName>
): Action | null => {
  if (!available.has("competition")) {
    return null;
  }
  const candidates = pairCandidates(position, counts);
  dropRejected(position, candidates);
  const [first, second] = candidates;
  if (first === undefined || second === undefined) {
    return null;
  }
  return {
    action: "competition",
    groups: [
      [first, second],
      [first, second],
    ],
  };
};

export const chooseNormalAction = (view: PlayerView): Action => {
  const position = positionFromView(view);
  const counts = countCards(view.hand);
  const descending = expandCounts(counts, true);
  const available = new Set(view.actions_available);
  const steps: (() => Action | null)[] = [
    () => tripleGift(counts, available),
    () => matchingPairsCompetition(position, counts, available),
    () => idealDiscard(position, descending, available),
    () => giftBySimulation(position, counts, available),
    () => secretChoice(position, counts, available),
    () => securedDiscard(position, descending, available),
    () => simulatedDiscard(position, descending, available),
    () => competitionChoice(position, counts, available),
  ];
  for (const step of steps) {
    const action = step();
    if (action !== null) {
      return action;
    }
  }
  throw new Error("no legal action available");
};
