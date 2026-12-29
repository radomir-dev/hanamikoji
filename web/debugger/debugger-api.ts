import { translateCurrent } from "@/lib/i18n/use-t.ts";

import { CARD_COUNTS } from "../components/cards.tsx";
import type { ApiOptions, BotOption, BotsResponse, Card, SessionResponse } from "./types.ts";

export const parseHand = (value: string | null): Card[] => {
  const cards: Card[] = [];
  for (const ch of value ?? "") {
    const card = Number(ch);
    if (!Number.isInteger(card) || card < 0 || card > 6 || cards.length >= 6) {
      continue;
    }
    const limit = CARD_COUNTS[card] ?? 0;
    if (cards.filter((c) => c === card).length >= limit) {
      continue;
    }
    cards.push(card);
  }
  return cards;
};

export const parseCards = (value: string | null): Card[] => {
  if (value === null || value === "") {
    return [];
  }
  return value
    .split(",")
    .map(Number)
    .filter((card) => Number.isInteger(card) && card >= 0 && card <= 6);
};

const payloadError = (data: unknown): string | null => {
  if (typeof data !== "object" || data === null || !("error" in data)) {
    return null;
  }
  return typeof data.error === "string" ? data.error : null;
};

export const errorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

export const isSessionResponse = (data: unknown): data is SessionResponse => isRecord(data) && "session" in data;

const isBotOption = (value: unknown): value is BotOption =>
  isRecord(value) &&
  typeof value.name === "string" &&
  typeof value.language === "string" &&
  typeof value.source === "string" &&
  (value.wins === null || typeof value.wins === "number") &&
  (value.games === null || typeof value.games === "number");

export const isBotsResponse = (data: unknown): data is BotsResponse =>
  isRecord(data) && "bots" in data && Array.isArray(data.bots) && data.bots.every(isBotOption);

export const api = async <T>(
  path: string,
  guard: (data: unknown) => data is T,
  { method = "GET", body }: ApiOptions = {}
): Promise<T> => {
  const hasBody = body !== undefined;
  const response = await fetch(path, {
    method,
    headers: hasBody ? { "Content-Type": "application/json" } : {},
    body: hasBody ? JSON.stringify(body) : undefined,
  });
  let data: unknown = {};
  try {
    data = await response.json();
  } catch (error) {
    throw new Error(translateCurrent("common.error.badResponse", { status: response.status }), { cause: error });
  }
  if (!response.ok) {
    const error = payloadError(data);
    if (error !== null && error !== "") {
      throw new Error(error);
    }
    throw new Error(translateCurrent("common.error.serverError", { status: response.status }));
  }
  if (!guard(data)) {
    throw new Error(translateCurrent("common.error.badResponse", { status: response.status }));
  }
  return data;
};
