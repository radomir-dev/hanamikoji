import { useMemo, useRef, useState } from "react";

import { parseCards, parseHand } from "./debugger-api.ts";
import type { DebuggerDerivedState, DebuggerQuery, DebuggerSessionState, DebuggerState } from "./debugger-context.ts";
import type { BotOption, SessionSnapshot } from "./types.ts";

const useDebuggerDerived = (query: DebuggerQuery): DebuggerDerivedState => {
  const [bots, setBots] = useState<BotOption[]>([]);
  const [botsLoaded, setBotsLoaded] = useState(false);
  const setupHand = useMemo(() => parseHand(query.setupHandParam), [query.setupHandParam]);
  const selectedCards = useMemo(() => parseCards(query.cardsParam), [query.cardsParam]);
  const effectiveBot = bots.some((bot) => bot.name === query.botParam) ? query.botParam : "";
  return {
    bots,
    setBots,
    botsLoaded,
    setBotsLoaded,
    setupHand,
    selectedCards,
    effectiveBot,
  };
};

const useDebuggerSessionState = (): DebuggerSessionState => {
  const [session, setSession] = useState<SessionSnapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [busyText, setBusyText] = useState("");
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");
  const [fatalError, setFatalError] = useState("");
  const firstTokenEffect = useRef(true);
  const restoringRef = useRef<string | null>(null);
  return {
    session,
    setSession,
    busy,
    setBusy,
    busyText,
    setBusyText,
    formError,
    setFormError,
    actionError,
    setActionError,
    fatalError,
    setFatalError,
    firstTokenEffect,
    restoringRef,
  };
};

export const useDebuggerState = (query: DebuggerQuery): DebuggerState => {
  const data = useDebuggerDerived(query);
  const session = useDebuggerSessionState();
  return { ...data, ...session };
};
