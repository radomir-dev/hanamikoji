import { legalActions } from "../engine/moves.ts";
import type { Game } from "../engine/rules.ts";
import type { Action, Seat } from "../engine/types.ts";
import type { SearchMove, UctMove } from "./uct-mcts-types.ts";

const actionKey = (action: Action): string => JSON.stringify(action);

const sortedKey = (cards: readonly number[]): string => [...cards].toSorted((left, right) => left - right).join(",");

const giftChoices = (cards: readonly number[]): SearchMove[] => {
  const seen = new Set<number>();
  const moves: SearchMove[] = [];
  for (const [index, card] of cards.entries()) {
    if (seen.has(card)) {
      continue;
    }
    seen.add(card);
    moves.push({ move: { kind: "choice", choice: index }, key: `gift:${card}` });
  }
  return moves;
};

const competitionChoices = (groups: readonly [number[], number[]]): SearchMove[] => {
  const seen = new Set<string>();
  const moves: SearchMove[] = [];
  for (const [index, group] of groups.entries()) {
    const key = `competition:${sortedKey(group)}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    moves.push({ move: { kind: "choice", choice: index }, key });
  }
  return moves;
};

const choiceMoves = (game: Game): SearchMove[] => {
  const { pending } = game;
  if (!pending) {
    return [];
  }
  if (pending.kind === "gift") {
    return giftChoices(pending.cards);
  }
  return competitionChoices(pending.groups);
};

const actionMoves = (game: Game, seat: Seat): SearchMove[] => {
  const seen = new Set<string>();
  const moves: SearchMove[] = [];
  for (const action of legalActions(game, seat)) {
    const key = `action:${actionKey(action)}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    moves.push({ move: { kind: "action", action }, key });
  }
  return moves;
};

export const legalMoves = (game: Game): SearchMove[] => {
  const { waiting } = game;
  if (!waiting) {
    return [];
  }
  if (waiting.kind === "choice") {
    return choiceMoves(game);
  }
  return actionMoves(game, waiting.seat);
};

export const applyMove = (game: Game, move: UctMove): void => {
  const { waiting } = game;
  if (!waiting) {
    throw new Error("no waiting player");
  }
  if (move.kind === "action") {
    game.applyAction(waiting.seat, move.action);
    return;
  }
  game.applyChoice(waiting.seat, move.choice);
};

export const isTerminal = (game: Game, rootRound: number): boolean => game.winner !== null || game.round !== rootRound;
