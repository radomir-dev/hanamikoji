import type { Pending, Seat } from "../engine/types.ts";
import { IllegalMoveError, cardInt, isRecord, take } from "../engine/validation.ts";
import type { DebugGame } from "./debug-game.ts";
import { otherSeat, parseCards } from "./debug-types.ts";

const parseActionName = (value: unknown): "secret" | "trade_off" | "gift" | "competition" => {
  if (value !== "secret" && value !== "trade_off" && value !== "gift" && value !== "competition") {
    throw new IllegalMoveError(`unknown action: ${String(value)}`);
  }
  return value;
};

const recordGift = (game: DebugGame, player: Seat, cards: number[]): void => {
  take(game.hands, player, cards);
  game.used[player].add("gift");
  game.pending = { kind: "gift", cards: [...cards], active: player };
  game.waiting = { kind: "choice", seat: otherSeat(player) };
  game.history.push({ seat: player, action: "gift", cards: [...cards], choice: null });
};

const recordCompetition = (game: DebugGame, player: Seat, rawGroups: unknown): void => {
  if (!Array.isArray(rawGroups) || rawGroups.length !== 2) {
    throw new IllegalMoveError("competition needs two groups");
  }
  const groups: [number[], number[]] = [parseCards(rawGroups[0], 2), parseCards(rawGroups[1], 2)];
  take(game.hands, player, [...groups[0], ...groups[1]]);
  game.used[player].add("competition");
  game.pending = { kind: "competition", groups, active: player };
  game.waiting = { kind: "choice", seat: otherSeat(player) };
  game.history.push({ seat: player, action: "competition", groups, choice: null });
};

export const applyDebugAction = (game: DebugGame, player: Seat, rawAction: unknown): void => {
  if (game.waiting.kind !== "action" || game.waiting.seat !== player) {
    throw new IllegalMoveError(`player ${player} is not choosing an action`);
  }
  if (!isRecord(rawAction)) {
    throw new IllegalMoveError("action must be an object");
  }
  const data = rawAction;
  const name = parseActionName(data.action);
  if (game.used[player].has(name)) {
    throw new IllegalMoveError(`action already used: ${name}`);
  }
  if (name === "secret") {
    playSecret(game, player, cardInt(data.card));
  } else if (name === "trade_off") {
    playTradeOff(game, player, parseCards(data.cards, 2));
  } else if (name === "gift") {
    recordGift(game, player, parseCards(data.cards, 3));
  } else {
    recordCompetition(game, player, data.groups);
  }
};

const playSecret = (game: DebugGame, player: Seat, card: number): void => {
  take(game.hands, player, [card]);
  game.secrets[player] = card;
  game.history.push({ seat: player, action: "secret", cards: [card] });
  game.used[player].add("secret");
  game.finishTurn();
};

const playTradeOff = (game: DebugGame, player: Seat, cards: number[]): void => {
  take(game.hands, player, cards);
  game.discards[player] = [...cards];
  game.history.push({ seat: player, action: "trade_off", cards: [...cards] });
  game.used[player].add("trade_off");
  game.finishTurn();
};

const resolveGift = (
  game: DebugGame,
  player: Seat,
  pending: Extract<Pending, { kind: "gift" }>,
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
  game: DebugGame,
  player: Seat,
  pending: Extract<Pending, { kind: "competition" }>,
  choice: number
): void => {
  if (choice !== 0 && choice !== 1) {
    throw new IllegalMoveError(`choice out of range: ${choice}`);
  }
  for (const card of pending.groups[choice] ?? []) {
    game.place(player, card);
  }
  for (const card of pending.groups[otherSeat(choice === 0 ? 0 : 1)] ?? []) {
    game.place(pending.active, card);
  }
};

export const applyDebugChoice = (game: DebugGame, player: Seat, rawChoice: unknown): void => {
  if (game.waiting.kind !== "choice" || game.waiting.seat !== player || game.pending === null) {
    throw new IllegalMoveError(`player ${player} is not choosing an offer`);
  }
  if (typeof rawChoice !== "number" || !Number.isInteger(rawChoice)) {
    throw new IllegalMoveError("choice must be an integer");
  }
  if (game.pending.kind === "gift") {
    resolveGift(game, player, game.pending, rawChoice);
  } else {
    resolveCompetition(game, player, game.pending, rawChoice);
  }
  const entry = game.history.at(-1);
  if (entry) {
    entry.choice = rawChoice;
  }
  game.pending = null;
  game.finishTurn();
};

export const applyHiddenDebugAction = (game: DebugGame, player: Seat, name: string): void => {
  if (player !== 0) {
    throw new IllegalMoveError("only the opponent can play a hidden action");
  }
  if (game.waiting.kind !== "action" || game.waiting.seat !== player) {
    throw new IllegalMoveError(`player ${player} is not choosing an action`);
  }
  if (name !== "secret" && name !== "trade_off") {
    throw new IllegalMoveError(`action needs cards: ${name}`);
  }
  if (game.used[player].has(name)) {
    throw new IllegalMoveError(`action already used: ${name}`);
  }
  game.used[player].add(name);
  if (name === "secret") {
    game.secretPending = true;
    game.history.push({ seat: player, action: "secret", cards: [null] });
  } else {
    game.unknownTradeOff += 2;
    game.history.push({ seat: player, action: "trade_off", cards: [null, null] });
  }
  game.finishTurn();
};
