import type { Options } from "nuqs";
import type { Dispatch, RefObject, SetStateAction } from "react";

import type { BotOption, Card, HistoryMode, SessionSnapshot } from "./types.ts";

export type StringSetter = (
  value: string | null | ((old: string | null) => string | null),
  options?: Options
) => Promise<URLSearchParams>;

export type DefaultStringSetter = (
  value: string | null | ((old: string) => string | null),
  options?: Options
) => Promise<URLSearchParams>;

export type IntegerSetter = (
  value: number | null | ((old: number | null) => number | null),
  options?: Options
) => Promise<URLSearchParams>;

export type DefaultIntegerSetter = (
  value: number | null | ((old: number) => number | null),
  options?: Options
) => Promise<URLSearchParams>;

export interface DebuggerQuery {
  token: string | null;
  setToken: StringSetter;
  botParam: string;
  setBotParam: DefaultStringSetter;
  firstParam: number;
  setFirstParam: DefaultIntegerSetter;
  setupHandParam: string;
  setSetupHandParam: DefaultStringSetter;
  actionParam: string | null;
  setActionParam: StringSetter;
  cardsParam: string;
  setCardsParam: DefaultStringSetter;
  offerParam: number | null;
  setOfferParam: IntegerSetter;
  drawParam: number | null;
  setDrawParam: IntegerSetter;
}

export interface DebuggerDerivedState {
  bots: BotOption[];
  setBots: Dispatch<SetStateAction<BotOption[]>>;
  botsLoaded: boolean;
  setBotsLoaded: Dispatch<SetStateAction<boolean>>;
  setupHand: Card[];
  selectedCards: Card[];
  effectiveBot: string;
}

export interface DebuggerSessionState {
  session: SessionSnapshot | null;
  setSession: Dispatch<SetStateAction<SessionSnapshot | null>>;
  busy: boolean;
  setBusy: Dispatch<SetStateAction<boolean>>;
  busyText: string;
  setBusyText: Dispatch<SetStateAction<string>>;
  formError: string;
  setFormError: Dispatch<SetStateAction<string>>;
  actionError: string;
  setActionError: Dispatch<SetStateAction<string>>;
  fatalError: string;
  setFatalError: Dispatch<SetStateAction<string>>;
  firstTokenEffect: RefObject<boolean>;
  restoringRef: RefObject<string | null>;
}

export type DebuggerState = DebuggerDerivedState & DebuggerSessionState;

export type DebuggerContext = DebuggerQuery & DebuggerState;

export type ActiveDebuggerContext = DebuggerContext & { session: SessionSnapshot };

export type CommandName = "action" | "draw" | "choice" | "reveal" | "undo" | "calculate" | "confirm";

export interface CommandOptions {
  name: CommandName;
  body: unknown;
  message: string;
  clearSelection?: boolean;
  history?: HistoryMode;
}
