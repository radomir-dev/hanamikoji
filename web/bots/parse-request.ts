import type { ActionName, HistoryEntry, Offer, PlayerView } from "../engine/types.ts";
import { isMessageObject } from "./protocol.ts";
import type { BotRequest } from "./types.ts";

const PLAYER_NUMBER_KEYS = [
  "player",
  "round",
  "turns_taken",
  "first_player",
  "active_player",
  "draw_pile_remaining",
] as const;

const PLAYER_ARRAY_KEYS = ["geisha_values", "geisha_owner", "hand", "discards", "unseen_counts"] as const;

const isNumber = (value: unknown): value is number => typeof value === "number";

const isActionName = (value: unknown): value is ActionName =>
  value === "secret" || value === "trade_off" || value === "gift" || value === "competition";

const isNumberArray = (value: unknown): value is number[] => Array.isArray(value) && value.every(isNumber);

const isNullableNumber = (value: unknown): value is number | null => value === null || isNumber(value);

const isNullableNumberArray = (value: unknown): value is (number | null)[] =>
  Array.isArray(value) && value.every(isNullableNumber);

const isActionNameArray = (value: unknown): value is ActionName[] => Array.isArray(value) && value.every(isActionName);

const isPair = <T>(value: unknown, check: (item: unknown) => item is T): value is [T, T] =>
  Array.isArray(value) && value.length === 2 && check(value[0]) && check(value[1]);

const isNumberPair = (value: unknown): value is [number, number] => isPair(value, isNumber);

const isHistoryEntry = (value: unknown): value is HistoryEntry => {
  if (!isMessageObject(value) || !isNumber(value.seat) || !isActionName(value.action)) {
    return false;
  }
  if (value.cards !== undefined && !isNullableNumberArray(value.cards)) {
    return false;
  }
  if (value.groups !== undefined && !isPair(value.groups, isNumberArray)) {
    return false;
  }
  return value.choice === undefined || isNullableNumber(value.choice);
};

const hasPlayerArrays = (value: Record<string, unknown>): boolean =>
  PLAYER_ARRAY_KEYS.every((key) => isNumberArray(value[key]));

const hasPlayerPairFields = (value: Record<string, unknown>): boolean =>
  isNumberPair(value.score) &&
  isPair(value.public, isNumberArray) &&
  isPair(value.actions_used, isActionNameArray) &&
  isActionNameArray(value.actions_available);

const isPlayerView = (value: unknown): value is PlayerView => {
  if (!isMessageObject(value)) {
    return false;
  }
  const hasNumbers = PLAYER_NUMBER_KEYS.every((key) => isNumber(value[key]));
  const hasOptionalNumbers = isNullableNumber(value.drawn_card) && isNullableNumber(value.secret);
  const hasHistory = Array.isArray(value.round_history) && value.round_history.every(isHistoryEntry);
  return hasNumbers && hasPlayerArrays(value) && hasPlayerPairFields(value) && hasOptionalNumbers && hasHistory;
};

const isOffer = (value: unknown): value is Offer => {
  if (!isMessageObject(value)) {
    return false;
  }
  if (value.kind === "gift") {
    return isNumberArray(value.cards);
  }
  return value.kind === "competition" && isPair(value.groups, isNumberArray);
};

const parseGameOver = (value: Record<string, unknown>): BotRequest | null => {
  const { winner_seat: winnerSeat, reason, score } = value;
  if (!isNumber(winnerSeat) || !isNumberPair(score)) {
    return null;
  }
  if (reason !== "normal" && reason !== "forfeit") {
    return null;
  }
  return { type: "game_over", winner_seat: winnerSeat, reason, score };
};

const parseHello = (value: Record<string, unknown>): BotRequest | null => {
  const { protocol, time_limit_ms: timeLimitMs } = value;
  if (!isNumber(protocol) || !isNumber(timeLimitMs)) {
    return null;
  }
  return { type: "hello", protocol, time_limit_ms: timeLimitMs };
};

const parseRequestMessage = (value: Record<string, unknown>): BotRequest | null => {
  if (value.type === "hello") {
    return parseHello(value);
  }
  if (value.type === "game_over") {
    return parseGameOver(value);
  }
  const { id } = value;
  if (!isNumber(id) || !isPlayerView(value.state)) {
    return null;
  }
  if (value.type === "choose_action") {
    return { type: "choose_action", id, state: value.state };
  }
  if (value.type === "respond_offer" && isOffer(value.offer)) {
    return { type: "respond_offer", id, state: value.state, offer: value.offer };
  }
  return null;
};

export const parseRequest = (value: unknown): BotRequest | null =>
  isMessageObject(value) ? parseRequestMessage(value) : null;
