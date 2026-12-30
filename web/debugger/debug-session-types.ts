import type { Offer, PlayerView } from "@/engine/types.ts";
import { isRecord } from "@/engine/validation.ts";

import type { ActionPayload } from "./types.ts";

export type BotReply = { type: "action"; action: unknown } | { type: "choice"; choice: unknown };

export interface BotLogEntry {
  id: number;
  kind: "choose_action" | "respond_offer";
  state: PlayerView;
  offer: Offer | null;
  reply: BotReply | null;
  result: unknown;
  latency_ms: number | null;
  error: string | null;
}

export interface DecisionRecord {
  kind: "action" | "choice" | "auto_offer";
  action?: ActionPayload;
  choice?: number;
  forced?: boolean;
  entry?: BotLogEntry | null;
}

export interface SessionCommand {
  name: string;
  payload: unknown;
}

export interface SlimLogRecord {
  kind: string;
  reply: unknown;
  latency_ms: unknown;
  error: unknown;
  result: unknown;
}

export const isBotReply = (value: unknown): value is BotReply => {
  if (!isRecord(value)) {
    return false;
  }
  if (value.type === "action") {
    return true;
  }
  return value.type === "choice" && typeof value.choice === "number";
};

export const isSlimLogRecord = (value: unknown): value is SlimLogRecord =>
  isRecord(value) && typeof value.kind === "string" && "reply" in value && "result" in value;

export const payloadRecord = (value: unknown): Record<string, unknown> => (isRecord(value) ? value : {});

export const payloadField = (value: unknown, field: string): unknown => payloadRecord(value)[field];

export const isActionPayload = (value: unknown): value is ActionPayload =>
  isRecord(value) && (value.action === undefined || typeof value.action === "string");

export interface SessionHost {
  botName: string;
  timeout: number;
  initialHand: number[];
  firstPlayer: 0 | 1;
  botVersion: string;
  client: import("@/bots/client-bot.ts").ClientBot | null;
  error: string | null;
  log: BotLogEntry[];
  nextLogId: number;
  commands: SessionCommand[];
  notice: string | null;
  decision: DecisionRecord | null;
  replayLog: unknown[] | null;
  game: import("./debug-game.ts").DebugGame;
  readonly phase: import("./types.ts").SessionSnapshot["phase"];
  fail: (message: string) => void;
  finishGame: () => void;
  close: () => void;
  record: (name: string, payload: unknown) => void;
  fresh: () => SessionHost;
}

export type SessionFactory = (botName: string, timeout: number, hand: unknown, firstPlayer: number) => SessionHost;

const COMMAND_NAMES = new Set(["hand", "draw", "calculate", "confirm", "action", "choice", "reveal", "undo"]);

export const isSessionCommandName = (name: string): boolean => COMMAND_NAMES.has(name);
