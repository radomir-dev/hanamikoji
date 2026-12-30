import { BOT_META, botMeta } from "@/bots/registry.ts";
import { translateCurrent } from "@/lib/i18n/use-t.ts";
import { decodeToken } from "@/lib/state-codec.ts";

import { CARD_COUNTS } from "../components/cards.tsx";
import { LocalDebugSession } from "./local-debug-session.ts";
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

const bots = (): BotOption[] =>
  BOT_META.map((meta) => ({
    name: meta.name,
    language: meta.language,
    source: meta.source,
    wins: meta.wins,
    games: meta.games,
  }));

const timeoutFor = (meta: { timeoutMs: number | null } | undefined): number => (meta?.timeoutMs ?? 2000) / 1000;

const requireMeta = (name: unknown) => {
  if (typeof name !== "string") {
    throw new TypeError("unknown bot");
  }
  const meta = botMeta(name);
  if (meta === undefined) {
    throw new Error(`unknown bot: ${name}`);
  }
  return meta;
};

const hasBotName = (value: unknown): value is { bot: string } => isRecord(value) && typeof value.bot === "string";

const decodeState = async (token: unknown): Promise<{ bot: string }> => {
  if (typeof token !== "string" || token === "") {
    throw new Error("state token is required");
  }
  let state: unknown;
  try {
    state = await decodeToken(token);
  } catch (error) {
    throw new Error(errorMessage(error), { cause: error });
  }
  if (!hasBotName(state)) {
    throw new Error("invalid session state");
  }
  return state;
};

class LocalDebugger {
  private session: LocalDebugSession | null = null;

  async start(body: Record<string, unknown>): Promise<SessionResponse> {
    const meta = requireMeta(body.bot);
    const first = typeof body.first_player === "number" ? body.first_player : 0;
    try {
      const session = new LocalDebugSession(meta.name, timeoutFor(meta), body.hand, first);
      this.session?.close();
      this.session = session;
      return { session: await session.snapshot() };
    } catch (error) {
      throw new Error(errorMessage(error), { cause: error });
    }
  }

  async restore(body: Record<string, unknown>): Promise<SessionResponse> {
    const state = await decodeState(body.state);
    const meta = requireMeta(state.bot);
    try {
      const session = await LocalDebugSession.restore(meta.name, timeoutFor(meta), state);
      this.session?.close();
      this.session = session;
      return { session: await session.snapshot() };
    } catch (error) {
      throw new Error(errorMessage(error), { cause: error });
    }
  }

  async command(name: string, body: Record<string, unknown>): Promise<SessionResponse> {
    if (this.session === null) {
      throw new Error("no active session");
    }
    try {
      return { session: await this.session.command(name, body) };
    } catch (error) {
      throw new Error(errorMessage(error), { cause: error });
    }
  }

  close(): void {
    this.session?.close();
    this.session = null;
  }
}

const debuggerState = new LocalDebugger();

const sessionCommand = async (
  path: string,
  method: string,
  payload: Record<string, unknown>
): Promise<{ data: unknown } | null> => {
  if (path === "/api/session" && method === "POST") {
    return { data: await debuggerState.start(payload) };
  }
  if (path === "/api/session" && method === "DELETE") {
    debuggerState.close();
    return { data: { session: null } };
  }
  if (path === "/api/session/restore" && method === "POST") {
    return { data: await debuggerState.restore(payload) };
  }
  if (path.startsWith("/api/session/") && method === "POST") {
    const name = path.slice("/api/session/".length);
    return { data: await debuggerState.command(name, payload) };
  }
  return null;
};

const route = async (path: string, method: string, payload: Record<string, unknown>): Promise<unknown> => {
  if (path === "/api/bots" && method === "GET") {
    return { bots: bots() };
  }
  const result = await sessionCommand(path, method, payload);
  if (result === null) {
    throw new Error(`not found: ${path}`);
  }
  return result.data;
};

export const api = async <T>(
  path: string,
  guard: (data: unknown) => data is T,
  options: ApiOptions = {}
): Promise<T> => {
  const { method = "GET", body = {} } = options;
  const payload = isRecord(body) ? body : {};
  const data = await route(path, method, payload);
  if (!guard(data)) {
    throw new Error(translateCurrent("common.error.badResponse", { status: 400 }));
  }
  return data;
};
