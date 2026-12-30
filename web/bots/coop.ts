import { Random } from "../engine/rng.ts";
import type { Game } from "../engine/rules.ts";
import { cloneGame, sampleGame } from "../engine/sampling.ts";
import type { Action, Offer, PlayerView, Seat } from "../engine/types.ts";
import { chooseCoopAction, chooseCoopOffer, offerSplits, shortlistActions, TARGET_OWNER } from "./coop-policy.ts";
import type { Bot } from "./types.ts";

const DEFAULT_BUDGET_MS = 1500;
const ROLLOUT_CANDIDATES = 6;
const MAX_STEPS = 60;
const SHORTLIST = 12;
const NEVER = 1_000_000;

export interface CoopOptions {
  budgetMs?: number;
  worlds?: number;
  seed?: number | bigint;
}

const offerOf = (game: Game): Offer => {
  const { pending } = game;
  if (pending === null) {
    throw new Error("no pending offer");
  }
  if (pending.kind === "gift") {
    return { kind: "gift", cards: [...pending.cards] };
  }
  return { kind: "competition", groups: [[...pending.groups[0]], [...pending.groups[1]]] };
};

const targetMatches = (game: Game): number => {
  let matches = 0;
  for (const [geisha, owner] of TARGET_OWNER.entries()) {
    matches += game.marks[geisha] === owner ? 1 : 0;
  }
  return matches;
};

const margin = (game: Game): number => (game.winner === null ? 1 + targetMatches(game) / 7 : 0);

const finishRound = (game: Game, endRound: number, rng: Random): number => {
  for (let step = 0; step < MAX_STEPS; step += 1) {
    const { waiting } = game;
    if (game.winner !== null || game.round !== endRound || waiting === null) {
      return margin(game);
    }
    const view = game.view(waiting.seat);
    if (waiting.kind === "action") {
      game.applyAction(waiting.seat, chooseCoopAction(view, rng, ROLLOUT_CANDIDATES));
    } else {
      game.applyChoice(waiting.seat, chooseCoopOffer(view, offerOf(game), rng));
    }
  }
  return 0;
};

type Candidate = { kind: "action"; action: Action } | { kind: "choice"; choice: number };

const valueOf = (world: Game, hero: Seat, candidate: Candidate, rng: Random): number => {
  const game = cloneGame(world);
  game.maxRounds = NEVER;
  const endRound = game.round;
  if (candidate.kind === "action") {
    game.applyAction(hero, candidate.action);
  } else {
    game.applyChoice(hero, candidate.choice);
  }
  return finishRound(game, endRound, rng);
};

interface Position {
  view: PlayerView;
  offer: Offer | null;
}

const search = ({ view, offer }: Position, candidates: Candidate[], options: CoopOptions, rng: Random) => {
  const hero: Seat = view.player === 0 ? 0 : 1;
  const totals = candidates.map(() => 0);
  const deadline = performance.now() + (options.budgetMs ?? DEFAULT_BUDGET_MS);
  let worlds = 0;
  while (options.worlds === undefined ? performance.now() < deadline : worlds < options.worlds) {
    const world = sampleGame(view, offer, rng);
    for (const [index, candidate] of candidates.entries()) {
      totals[index] = (totals[index] ?? 0) + valueOf(world, hero, candidate, rng);
    }
    worlds += 1;
  }
  let best = 0;
  for (const [index, total] of totals.entries()) {
    if (total > (totals[best] ?? 0)) {
      best = index;
    }
  }
  return candidates[best];
};

export const createCoopBot = (options: CoopOptions = {}): Bot => {
  const rng = new Random(options.seed ?? 1);
  return {
    name: "coop",
    version: "1",
    chooseAction: (view) => {
      const candidates = shortlistActions(view, SHORTLIST, rng).map((action): Candidate => ({
        kind: "action",
        action,
      }));
      const move = candidates.length === 1 ? candidates[0] : search({ view, offer: null }, candidates, options, rng);
      if (move?.kind !== "action") {
        throw new Error("no legal action");
      }
      return move.action;
    },
    respondOffer: (view, offer) => {
      const candidates = offerSplits(offer).map((_, choice): Candidate => ({ kind: "choice", choice }));
      const move = search({ view, offer }, candidates, options, rng);
      return move?.kind === "choice" ? move.choice : 0;
    },
  };
};

export const bot: Bot = createCoopBot();
