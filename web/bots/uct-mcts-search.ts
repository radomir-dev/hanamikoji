import { Game, MAX_ROUNDS_DEFAULT } from "../engine/rules.ts";
import type { Offer, PlayerView, Seat } from "../engine/types.ts";
import { seatOf } from "../engine/types.ts";
import { createFastRng, Rng } from "./buaa-montecarlo-prng.ts";
import { applyMove, isTerminal, legalMoves } from "./uct-mcts-moves.ts";
import { runPlayout } from "./uct-mcts-rollout.ts";
import type { SearchMove, SearchResult, UctMctsOptions, UctMove, UctNode } from "./uct-mcts-types.ts";
import { sampleRootGame } from "./uct-mcts-world.ts";

const DEFAULT_ITERATIONS = 3000;
const DEFAULT_SEED = 1;
const DEFAULT_EXPLORATION = Math.SQRT2;

interface SearchContext {
  view: PlayerView;
  offer: Offer | null;
  root: UctNode;
  rootSeat: Seat;
  game: Game;
  rootMoves: SearchMove[];
  rootKeys: Set<string>;
  master: Rng;
  exploration: number;
  maxIterations: number;
  deadline: number | null;
}

export const createNode = (move: UctMove | null, parent: UctNode | null): UctNode => ({
  move,
  parent,
  children: new Map(),
  visits: 0,
  sum: 0,
});

export const ucbScore = (
  child: UctNode,
  parentVisits: number,
  maximizeForRoot: boolean,
  exploration: number
): number => {
  if (child.visits === 0) {
    return Number.POSITIVE_INFINITY;
  }
  const mean = child.sum / child.visits;
  const exploit = maximizeForRoot ? mean : 1 - mean;
  const explore = exploration * Math.sqrt(Math.log(Math.max(1, parentVisits)) / child.visits);
  return exploit + explore;
};

export const selectChild = (
  node: UctNode,
  legalKeys: ReadonlySet<string>,
  maximizeForRoot: boolean,
  exploration: number
): UctNode | null => {
  let best: UctNode | null = null;
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const [key, child] of node.children) {
    if (!legalKeys.has(key)) {
      continue;
    }
    const score = ucbScore(child, node.visits, maximizeForRoot, exploration);
    if (score > bestScore) {
      best = child;
      bestScore = score;
    }
  }
  return best;
};

const expandNode = (node: UctNode, moves: readonly SearchMove[]): void => {
  for (const { move, key } of moves) {
    if (!node.children.has(key)) {
      node.children.set(key, createNode(move, node));
    }
  }
};

const legalKeySet = (moves: readonly SearchMove[]): Set<string> => new Set(moves.map((item) => item.key));

const descend = (context: SearchContext, game: Game, rootRound: number): UctNode => {
  let node = context.root;
  while (!isTerminal(game, rootRound)) {
    const child = chooseMove(context, node, game);
    if (child === null) {
      break;
    }
    node = child;
    if (node.visits === 0) {
      break;
    }
  }
  return node;
};

const chooseMove = (context: SearchContext, node: UctNode, game: Game): UctNode | null => {
  const atRoot = node === context.root;
  const moves = atRoot ? context.rootMoves : legalMoves(game);
  if (moves.length === 0) {
    return null;
  }
  expandNode(node, moves);
  const keys = atRoot ? context.rootKeys : legalKeySet(moves);
  const maximizeForRoot = game.waiting?.seat === context.rootSeat;
  const child = selectChild(node, keys, maximizeForRoot, context.exploration);
  if (child === null || child.move === null) {
    return null;
  }
  applyMove(game, child.move);
  return child;
};

const backpropagate = (node: UctNode, value: number): void => {
  for (let current: UctNode | null = node; current !== null; current = current.parent) {
    current.visits += 1;
    current.sum += value;
  }
};

const runIteration = (context: SearchContext): void => {
  const { game } = context;
  sampleRootGame(game, context.view, context.offer, context.master);
  const rootRound = game.round;
  const node = descend(context, game, rootRound);
  const rolloutRng = createFastRng(context.master.next());
  const value = runPlayout(game, rootRound, context.rootSeat, rolloutRng);
  backpropagate(node, value);
};

const seedValue = (seed: number | bigint | undefined): bigint => {
  if (seed === undefined) {
    return BigInt(DEFAULT_SEED);
  }
  return typeof seed === "bigint" ? seed : BigInt(Math.trunc(seed));
};

const buildContext = (view: PlayerView, offer: Offer | null, options: UctMctsOptions): SearchContext => {
  const game = new Game(0, MAX_ROUNDS_DEFAULT);
  sampleRootGame(game, view, offer, new Rng(seedValue(options.seed)));
  const rootMoves = legalMoves(game);
  return {
    view,
    offer,
    root: createNode(null, null),
    rootSeat: seatOf(view.player),
    game,
    rootMoves,
    rootKeys: new Set(rootMoves.map((item) => item.key)),
    master: new Rng(seedValue(options.seed)),
    exploration: options.exploration ?? DEFAULT_EXPLORATION,
    maxIterations: options.iterations ?? DEFAULT_ITERATIONS,
    deadline: options.budgetMs === undefined ? null : performance.now() + options.budgetMs,
  };
};

const expired = (context: SearchContext): boolean => context.deadline !== null && performance.now() >= context.deadline;

const runSearch = (context: SearchContext): number => {
  let completed = 0;
  while (completed < context.maxIterations) {
    if (completed > 0 && expired(context)) {
      break;
    }
    runIteration(context);
    completed += 1;
  }
  return completed;
};

const bestRootMove = (root: UctNode): UctMove | null => {
  let best: UctNode | null = null;
  for (const child of root.children.values()) {
    if (best === null || child.visits > best.visits) {
      best = child;
    }
  }
  return best?.move ?? null;
};

export const searchMove = (view: PlayerView, offer: Offer | null, options: UctMctsOptions = {}): SearchResult => {
  const context = buildContext(view, offer, options);
  const iterations = runSearch(context);
  return { move: bestRootMove(context.root), iterations };
};
