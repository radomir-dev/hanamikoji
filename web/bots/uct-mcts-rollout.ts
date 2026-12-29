import type { Game } from "../engine/rules.ts";
import { ACTION_NAMES } from "../engine/types.ts";
import type { Action, ActionName, Seat } from "../engine/types.ts";
import type { FastRng } from "./buaa-montecarlo-prng.ts";
import { fastIndex } from "./buaa-montecarlo-prng.ts";
import { evaluateGame } from "./uct-mcts-eval.ts";
import { isTerminal } from "./uct-mcts-moves.ts";

const pickCards = (hand: readonly number[], count: number, rng: FastRng): number[] | null => {
  const pool = [...hand];
  const picked: number[] = [];
  for (let index = 0; index < count; index += 1) {
    if (pool.length === 0) {
      return null;
    }
    const [card] = pool.splice(fastIndex(rng, pool.length), 1);
    if (card === undefined) {
      return null;
    }
    picked.push(card);
  }
  return picked;
};

const availableActions = (used: ReadonlySet<ActionName>): ActionName[] =>
  ACTION_NAMES.filter((name) => !used.has(name));

const ACTION_SIZES: Record<ActionName, number> = {
  secret: 1,
  trade_off: 2,
  gift: 3,
  competition: 4,
};

const buildAction = (game: Game, seat: Seat, name: ActionName, rng: FastRng): Action | null => {
  const cards = pickCards(game.hands[seat], ACTION_SIZES[name], rng);
  if (cards === null) {
    return null;
  }
  if (name === "secret") {
    return { action: "secret", card: cards[0] ?? 0 };
  }
  if (name === "trade_off") {
    return { action: "trade_off", cards };
  }
  if (name === "gift") {
    return { action: "gift", cards };
  }
  return {
    action: "competition",
    groups: [
      [cards[0] ?? 0, cards[1] ?? 0],
      [cards[2] ?? 0, cards[3] ?? 0],
    ],
  };
};

const randomAction = (game: Game, seat: Seat, rng: FastRng): Action | null => {
  const names = availableActions(game.used[seat]);
  const name = names[fastIndex(rng, names.length)];
  if (name === undefined) {
    return null;
  }
  return buildAction(game, seat, name, rng);
};

const randomChoice = (game: Game, rng: FastRng): number | null => {
  const { pending } = game;
  if (!pending) {
    return null;
  }
  if (pending.kind === "gift") {
    return pending.cards.length === 0 ? null : fastIndex(rng, pending.cards.length);
  }
  return fastIndex(rng, 2);
};

export const runPlayout = (game: Game, rootRound: number, rootSeat: Seat, rng: FastRng): number => {
  while (!isTerminal(game, rootRound)) {
    const { waiting } = game;
    if (!waiting) {
      break;
    }
    if (waiting.kind === "choice") {
      const choice = randomChoice(game, rng);
      if (choice === null) {
        break;
      }
      game.applyChoice(waiting.seat, choice);
      continue;
    }
    const action = randomAction(game, waiting.seat, rng);
    if (action === null) {
      break;
    }
    game.applyAction(waiting.seat, action);
  }
  return evaluateGame(game, rootSeat);
};
