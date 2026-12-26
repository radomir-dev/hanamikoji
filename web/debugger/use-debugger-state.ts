import { useMemo, useRef, useState } from "react";

import { parseCards, parseHand } from "./debugger-api.ts";

const useDebuggerDerived = (query) => {
  const [bots, setBots] = useState([]);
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

const useDebuggerSessionState = () => {
  const [session, setSession] = useState(null);
  const [busy, setBusy] = useState(false);
  const [busyText, setBusyText] = useState("");
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");
  const [fatalError, setFatalError] = useState("");
  const firstTokenEffect = useRef(true);
  const restoringRef = useRef(null);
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

export const useDebuggerState = (query) => {
  const data = useDebuggerDerived(query);
  const session = useDebuggerSessionState();
  return { ...data, ...session };
};
