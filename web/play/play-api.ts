import { translateCurrent } from "@/lib/i18n/use-t.ts";

import type { ActionName, BotsResponse, PlayBotOption, PlayResponse, PlaySnapshot } from "./types.ts";

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const isNumber = (value: unknown): value is number => typeof value === "number";
const isText = (value: unknown): value is string => typeof value === "string";
const isNumberArray = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every((item) => typeof item === "number");

const isBot = (value: unknown): boolean => isRecord(value) && isText(value.name) && isText(value.version);
const isLog = (value: unknown): boolean => {
  if (value === null) {
    return true;
  }
  return (
    isRecord(value) &&
    isText(value.id) &&
    typeof value.human_won === "boolean" &&
    isText(value.download_url) &&
    isText(value.review_url)
  );
};
const isOffer = (value: unknown): boolean => value === null || isRecord(value);

const isMode = (value: unknown): boolean => value === "human" || value === "bots";
const isOpponent = (value: unknown): boolean => value === null || isBot(value);

const isSnapshotBase = (value: Record<string, unknown>): boolean =>
  isMode(value.mode) &&
  isOpponent(value.opponent) &&
  isText(value.phase) &&
  isNumber(value.round) &&
  isNumber(value.seed) &&
  isBot(value.bot) &&
  Array.isArray(value.marks) &&
  isRecord(value.score) &&
  isRecord(value.geishas);

const isSnapshotTables = (value: Record<string, unknown>): boolean =>
  isRecord(value.public) &&
  isNumberArray(value.hand) &&
  Array.isArray(value.available_actions) &&
  isNumberArray(value.discards) &&
  Array.isArray(value.history) &&
  isRecord(value.used) &&
  isRecord(value.hand_counts);

const isSpectator = (value: unknown): boolean => {
  if (value === null) {
    return true;
  }
  return (
    isRecord(value) &&
    Array.isArray(value.hands) &&
    value.hands.every(isNumberArray) &&
    Array.isArray(value.secrets) &&
    value.secrets.every((card) => card === null || isNumber(card)) &&
    Array.isArray(value.discards) &&
    value.discards.every(isNumberArray) &&
    Array.isArray(value.history)
  );
};

const isSnapshotTail = (value: Record<string, unknown>): boolean =>
  isOffer(value.pending) &&
  isSpectator(value.spectator) &&
  isLog(value.log) &&
  (value.error === null || isText(value.error)) &&
  (value.winner === null || isText(value.winner));

const isSnapshotFields = (value: Record<string, unknown>): boolean => isSnapshotBase(value) && isSnapshotTables(value);

const isSnapshot = (value: unknown): value is PlaySnapshot =>
  isRecord(value) && isSnapshotFields(value) && isSnapshotTail(value);

const isPlayResponse = (data: unknown): data is PlayResponse =>
  isRecord(data) && (data.session === null || isSnapshot(data.session));

const isBotOption = (value: unknown): value is PlayBotOption => {
  if (!isRecord(value)) {
    return false;
  }
  const botFields = isText(value.name) && isText(value.language) && isText(value.source);
  const stats = value.wins === null || isNumber(value.wins);
  const games = value.games === null || isNumber(value.games);
  return botFields && stats && games;
};

const isBotsResponse = (data: unknown): data is BotsResponse =>
  isRecord(data) && Array.isArray(data.bots) && data.bots.every(isBotOption);

const payloadError = (data: unknown): string | null => {
  if (!isRecord(data) || !isText(data.error)) {
    return null;
  }
  return data.error;
};

export const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));

const request = async <T>(path: string, guard: (data: unknown) => data is T, init?: RequestInit): Promise<T> => {
  const response = await fetch(path, {
    ...init,
    headers: init?.body === undefined ? {} : { "Content-Type": "application/json" },
  });
  let data: unknown = {};
  try {
    data = await response.json();
  } catch (error) {
    throw new Error(translateCurrent("common.error.badResponse", { status: response.status }), { cause: error });
  }
  if (!response.ok) {
    const message = payloadError(data);
    throw new Error(message ?? translateCurrent("common.error.serverError", { status: response.status }));
  }
  if (!guard(data)) {
    throw new Error(translateCurrent("common.error.badResponse", { status: response.status }));
  }
  return data;
};

const post = async <T>(path: string, body: unknown, guard: (data: unknown) => data is T): Promise<T> =>
  await request(path, guard, { method: "POST", body: JSON.stringify(body) });

export const fetchBots = async (): Promise<PlayBotOption[]> => {
  const data = await request("/api/bots", isBotsResponse);
  return data.bots;
};

export const fetchPlaySession = async (): Promise<PlaySnapshot | null> => {
  const data = await request("/api/play", isPlayResponse);
  return data.session;
};

const requiredSession = (data: PlayResponse): PlaySnapshot => {
  if (data.session === null) {
    throw new Error(translateCurrent("play.api.noSession"));
  }
  return data.session;
};

export const startPlay = async (bot: string, first: number, opponent: string | null): Promise<PlaySnapshot> => {
  const body = opponent === null ? { bot, first_player: first } : { bot, opponent, first_player: first };
  return requiredSession(await post("/api/play", body, isPlayResponse));
};

export const stepPlay = async (): Promise<PlaySnapshot> =>
  requiredSession(await post("/api/play/step", {}, isPlayResponse));

const command = async (name: string, body: unknown): Promise<PlaySnapshot> => {
  const data = await post(`/api/play/${name}`, body, isPlayResponse);
  if (data.session === null) {
    throw new Error(translateCurrent("play.api.noSession"));
  }
  return data.session;
};

export const submitPlayAction = async (action: unknown): Promise<PlaySnapshot> => await command("action", { action });

export const submitPlayChoice = async (choice: number): Promise<PlaySnapshot> => await command("choice", { choice });

export const nextRound = async (): Promise<PlaySnapshot> => await command("round", {});

export const endPlay = async (): Promise<void> => {
  await fetch("/api/play", { method: "DELETE" });
};

export const actionPayload = (name: ActionName, cards: number[]) => {
  if (name === "secret") {
    return { action: "secret", card: cards[0] ?? null };
  }
  if (name === "competition") {
    return { action: "competition", groups: [cards.slice(0, 2), cards.slice(2, 4)] };
  }
  return { action: name, cards };
};
