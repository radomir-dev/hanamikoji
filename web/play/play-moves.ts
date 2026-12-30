import { otherSeat } from "../engine/types.ts";
import type { Action, ActionName, Seat } from "../engine/types.ts";
import { IllegalMoveError, take } from "../engine/validation.ts";
import type { PlayGame } from "./play-engine.ts";
import type { PlayPending } from "./play-types.ts";

const startGift = (game: PlayGame, player: Seat, cards: number[]): void => {
  take(game.hands, player, cards);
  game.used[player].add("gift");
  game.pendingOffer = { kind: "gift", cards: [...cards], active: player };
  game.pending = game.pendingOffer;
  game.waiting = { kind: "choice", seat: otherSeat(player) };
  game.history.push({ seat: player, action: "gift", cards: [...cards], choice: null });
};

const startCompetition = (game: PlayGame, player: Seat, groups: [number[], number[]]): void => {
  const copied: [number[], number[]] = [[...groups[0]], [...groups[1]]];
  take(game.hands, player, [...copied[0], ...copied[1]]);
  game.used[player].add("competition");
  game.pendingOffer = { kind: "competition", groups: copied, active: player };
  game.pending = game.pendingOffer;
  game.waiting = { kind: "choice", seat: otherSeat(player) };
  game.history.push({ seat: player, action: "competition", groups: copied, choice: null });
};

const playSecret = (game: PlayGame, player: Seat, card: number): void => {
  take(game.hands, player, [card]);
  game.secrets[player] = card;
  game.history.push({ seat: player, action: "secret", cards: [card] });
  game.used[player].add("secret");
  game.finishTurn();
};

const playTradeOff = (game: PlayGame, player: Seat, cards: number[]): void => {
  take(game.hands, player, cards);
  game.discards[player] = [...cards];
  game.history.push({ seat: player, action: "trade_off", cards: [...cards] });
  game.used[player].add("trade_off");
  game.finishTurn();
};

export const applyParsedAction = (game: PlayGame, player: Seat, action: Action): void => {
  if (action.action === "secret") {
    playSecret(game, player, action.card);
    return;
  }
  if (action.action === "trade_off") {
    playTradeOff(game, player, action.cards);
    return;
  }
  if (action.action === "gift") {
    startGift(game, player, action.cards);
    return;
  }
  startCompetition(game, player, action.groups);
};

const resolveGift = (
  game: PlayGame,
  player: Seat,
  pending: { cards: number[]; active: Seat },
  choice: number
): void => {
  const chosen = pending.cards[choice];
  if (choice < 0 || chosen === undefined) {
    throw new IllegalMoveError(`choice out of range: ${choice}`);
  }
  game.place(player, chosen);
  for (const [index, card] of pending.cards.entries()) {
    if (index !== choice) {
      game.place(pending.active, card);
    }
  }
};

const resolveCompetition = (
  game: PlayGame,
  player: Seat,
  pending: { groups: [number[], number[]]; active: Seat },
  choice: number
): void => {
  if (choice !== 0 && choice !== 1) {
    throw new IllegalMoveError(`choice out of range: ${choice}`);
  }
  for (const card of pending.groups[choice] ?? []) {
    game.place(player, card);
  }
  for (const card of pending.groups[otherSeat(choice)] ?? []) {
    game.place(pending.active, card);
  }
};

export const chosenCardsOf = (pending: PlayPending, choice: number): number[] => {
  if (pending === null) {
    return [];
  }
  if (pending.kind === "gift") {
    const card = pending.cards[choice];
    return card === undefined ? [] : [card];
  }
  return [...(pending.groups[choice] ?? [])];
};

export const resolveChoice = (game: PlayGame, player: Seat, choice: number): void => {
  const pending = game.pendingOffer;
  if (pending === null) {
    throw new IllegalMoveError("no pending offer");
  }
  if (pending.kind === "gift") {
    resolveGift(game, player, pending, choice);
  } else {
    resolveCompetition(game, player, pending, choice);
  }
  const entry = game.history.at(-1);
  if (entry) {
    entry.choice = choice;
  }
  game.pending = null;
  game.pendingOffer = null;
  game.finishTurn();
};

const validForGift = (game: PlayGame, choice: number): boolean => {
  const pending = game.pendingOffer;
  return pending !== null && pending.kind === "gift" && pending.cards[choice] !== undefined;
};

const validForCompetition = (game: PlayGame, choice: number): boolean => {
  const pending = game.pendingOffer;
  return pending !== null && pending.kind === "competition" && (choice === 0 || choice === 1);
};

export const validateChoice = (game: PlayGame, player: Seat, rawChoice: unknown): number => {
  if (game.waiting.kind !== "choice" || game.waiting.seat !== player || game.pendingOffer === null) {
    throw new IllegalMoveError(`player ${player} is not choosing an offer`);
  }
  if (typeof rawChoice !== "number" || !Number.isInteger(rawChoice)) {
    throw new IllegalMoveError("choice must be an integer");
  }
  const valid = validForGift(game, rawChoice) || validForCompetition(game, rawChoice);
  if (!valid) {
    throw new IllegalMoveError(`choice out of range: ${rawChoice}`);
  }
  return rawChoice;
};

export const isHiddenAction = (name: ActionName | undefined, action: Record<string, unknown>): boolean =>
  (name === "secret" && !("card" in action)) || (name === "trade_off" && !("cards" in action));
