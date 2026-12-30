import type { Action, Offer, PlayerView } from "../engine/types.ts";
import type { BotError } from "./errors.ts";

export const PROTOCOL_VERSION = 1;
export const MIN_STARTUP_TIMEOUT_MS = 15_000;

export interface Bot {
  readonly name: string;
  readonly version: string;
  chooseAction: (state: PlayerView) => Action | Promise<Action>;
  respondOffer: (state: PlayerView, offer: Offer) => number | Promise<number>;
}

export type GameOverReason = "normal" | "forfeit";

export interface HelloMessage {
  type: "hello";
  protocol: number;
  time_limit_ms: number;
}

export interface ChooseActionMessage {
  type: "choose_action";
  id: number;
  state: PlayerView;
}

export interface RespondOfferMessage {
  type: "respond_offer";
  id: number;
  state: PlayerView;
  offer: Offer;
}

export interface GameOverMessage {
  type: "game_over";
  winner_seat: number;
  reason: GameOverReason;
  score: [number, number];
}

export type BotRequest = HelloMessage | ChooseActionMessage | RespondOfferMessage | GameOverMessage;

export interface HelloReply {
  name: string;
  version: string;
}

export interface ActionReply {
  type: "action";
  id: number;
  action: unknown;
}

export interface ChoiceReply {
  type: "choice";
  id: number;
  choice: unknown;
}

export type BotReply = HelloReply | ActionReply | ChoiceReply;

export interface BotTransport {
  send: (message: BotRequest) => void;
  onMessage: (listener: (message: unknown) => void) => void;
  onFailure: (listener: (message: string) => void) => void;
  close: () => void;
}

export interface BotConnectionOptions {
  timeoutMs: number;
  startupTimeoutMs?: number;
  name?: string;
}

export interface PendingHello {
  resolve: (value: undefined) => void;
  reject: (error: BotError) => void;
  timer: ReturnType<typeof setTimeout>;
}

export interface PendingReply {
  id: number;
  expectedType: "action" | "choice";
  resolve: (reply: Record<string, unknown>) => void;
  reject: (error: BotError) => void;
  timer: ReturnType<typeof setTimeout>;
}

export type RequestPayload =
  | { type: "choose_action"; state: PlayerView }
  | { type: "respond_offer"; state: PlayerView; offer: Offer };
