import type { Game } from "./rules.ts";
import { otherSeat } from "./types.ts";
import type { Action, CompetitionPending, GiftPending, Seat } from "./types.ts";
import { IllegalMoveError, parseAction, take } from "./validation.ts";

export const applyGameAction = (game: Game, player: Seat, rawAction: unknown): void => {
  if (game.waiting?.kind !== "action" || game.waiting.seat !== player) {
    throw new IllegalMoveError(`player ${player} is not choosing an action`);
  }
  const action = parseAction(rawAction);
  if (game.used[player].has(action.action)) {
    throw new IllegalMoveError(`action already used: ${action.action}`);
  }
  recordAction(game, player, action);
};

export const applyGameChoice = (game: Game, player: Seat, rawChoice: unknown): void => {
  if (game.waiting?.kind !== "choice" || game.waiting.seat !== player || game.pending === null) {
    throw new IllegalMoveError(`player ${player} is not choosing an offer`);
  }
  if (typeof rawChoice !== "number" || !Number.isInteger(rawChoice)) {
    throw new IllegalMoveError("choice must be an integer");
  }
  resolveChoice(game, player, rawChoice);
  const entry = game.history.at(-1);
  if (entry) {
    entry.choice = rawChoice;
  }
  game.pending = null;
  game.finishTurn();
};

const recordAction = (game: Game, player: Seat, action: Action): void => {
  if (action.action === "secret") {
    recordSecret(game, player, action.card);
    return;
  }
  if (action.action === "trade_off") {
    recordTradeOff(game, player, action.cards);
    return;
  }
  if (action.action === "gift") {
    startGift(game, player, action.cards);
    return;
  }
  startCompetition(game, player, action.groups);
};

const recordSecret = (game: Game, player: Seat, card: number): void => {
  take(game.hands, player, [card]);
  game.secrets[player] = card;
  game.history.push({ seat: player, action: "secret", cards: [card] });
  game.used[player].add("secret");
  game.finishTurn();
};

const recordTradeOff = (game: Game, player: Seat, cards: number[]): void => {
  take(game.hands, player, cards);
  game.discards[player] = [...cards];
  game.history.push({ seat: player, action: "trade_off", cards: [...cards] });
  game.used[player].add("trade_off");
  game.finishTurn();
};

const startGift = (game: Game, player: Seat, cards: number[]): void => {
  take(game.hands, player, cards);
  game.used[player].add("gift");
  game.pending = { kind: "gift", cards: [...cards], active: player };
  game.waiting = { kind: "choice", seat: otherSeat(player) };
  game.history.push({ seat: player, action: "gift", cards: [...cards], choice: null });
};

const startCompetition = (game: Game, player: Seat, groups: [number[], number[]]): void => {
  take(game.hands, player, [...groups[0], ...groups[1]]);
  game.used[player].add("competition");
  const copy: [number[], number[]] = [[...groups[0]], [...groups[1]]];
  game.pending = { kind: "competition", groups: copy, active: player };
  game.waiting = { kind: "choice", seat: otherSeat(player) };
  game.history.push({ seat: player, action: "competition", groups: copy, choice: null });
};

const resolveChoice = (game: Game, player: Seat, choice: number): void => {
  const { pending } = game;
  if (!pending) {
    throw new IllegalMoveError("no pending offer");
  }
  if (pending.kind === "gift") {
    resolveGift(game, player, pending, choice);
    return;
  }
  resolveCompetition(game, player, pending, choice);
};

const resolveGift = (game: Game, player: Seat, pending: GiftPending, choice: number): void => {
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

const resolveCompetition = (game: Game, player: Seat, pending: CompetitionPending, choice: number): void => {
  if (choice !== 0 && choice !== 1) {
    throw new IllegalMoveError(`choice out of range: ${choice}`);
  }
  const chosen = pending.groups[choice] ?? [];
  const other = pending.groups[otherSeat(choice)] ?? [];
  for (const card of chosen) {
    game.place(player, card);
  }
  for (const card of other) {
    game.place(pending.active, card);
  }
};
