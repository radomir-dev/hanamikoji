import { translateCurrent } from "@/lib/i18n/use-t.ts";

import type { ReviewData, ReviewRound, SavedLog } from "./types.ts";

export const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));

export const parseLog = (text: string): unknown => {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error(translateCurrent("review.api.emptyContent"));
  }
  try {
    return JSON.parse(trimmed);
  } catch (error) {
    throw new Error(translateCurrent("review.api.invalidJson", { error: errorMessage(error) }), { cause: error });
  }
};

const serverError = (data: unknown): string | undefined => {
  if (typeof data !== "object" || data === null || !("error" in data)) {
    return undefined;
  }
  return typeof data.error === "string" ? data.error : undefined;
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const isReviewRound = (value: unknown): value is ReviewRound =>
  isRecord(value) && typeof value.number === "number" && typeof value.first_player === "string";

const isReviewData = (value: unknown): value is ReviewData => {
  if (!isRecord(value)) {
    return false;
  }
  const { players } = value;
  return (
    typeof value.hero === "string" &&
    Array.isArray(players) &&
    players.length === 2 &&
    Array.isArray(value.cards) &&
    Array.isArray(value.actions) &&
    Array.isArray(value.rounds) &&
    value.rounds.every(isReviewRound) &&
    Array.isArray(value.steps)
  );
};

export const postLog = async (payload: unknown): Promise<ReviewData> => {
  const response = await fetch("/api/log", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  let data: unknown = {};
  try {
    data = await response.json();
  } catch (error) {
    throw new Error(translateCurrent("common.error.badResponse", { status: response.status }), { cause: error });
  }
  if (!response.ok) {
    const message = serverError(data);
    if (message !== undefined && message !== "") {
      throw new Error(message);
    }
    throw new Error(translateCurrent("common.error.serverError", { status: response.status }));
  }
  if (!isReviewData(data)) {
    throw new Error(translateCurrent("common.error.badResponse", { status: response.status }));
  }
  return data;
};

const isSavedLog = (value: unknown): value is SavedLog =>
  isRecord(value) &&
  typeof value.id === "string" &&
  (value.table_id === null || typeof value.table_id === "string") &&
  Array.isArray(value.players) &&
  value.players.every((name) => typeof name === "string");

export const fetchSavedLogs = async (): Promise<SavedLog[]> => {
  const response = await fetch("/api/logs");
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const data: unknown = await response.json();
  if (!isRecord(data) || !Array.isArray(data.logs) || !data.logs.every(isSavedLog)) {
    throw new Error(translateCurrent("common.error.badResponse", { status: response.status }));
  }
  return data.logs;
};

export const fetchLatestLog = async (): Promise<ReviewData | null> => {
  const response = await fetch("/api/log");
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const data: unknown = await response.json();
  if (!isReviewData(data)) {
    throw new Error(translateCurrent("common.error.badResponse", { status: response.status }));
  }
  return data;
};
