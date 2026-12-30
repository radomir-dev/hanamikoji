import { useEffect } from "react";

import { translateCurrent } from "@/lib/i18n/use-t.ts";

import { api, errorMessage, isBotsResponse, isSessionResponse } from "./debugger-api.ts";
import { runCommand, startSession } from "./debugger-commands.ts";
import type { DebuggerContext } from "./debugger-context.ts";
import { findFallbackBot, syncPhaseSelection, syncSetupFromSnapshot } from "./debugger-helpers.ts";
import type { BotOption } from "./types.ts";

type LoadOptions = DebuggerContext & { isCancelled: () => boolean };

const applyBotFallback = (list: BotOption[], opts: DebuggerContext) => {
  if (opts.botParam !== "") {
    return;
  }
  const fallback = findFallbackBot(list);
  if (fallback !== "") {
    void opts.setBotParam(fallback, { history: "replace" });
  }
};

const restoreInitial = async (opts: LoadOptions) => {
  opts.restoringRef.current = opts.token;
  const data = await api("/api/session/restore", isSessionResponse, {
    method: "POST",
    body: { state: opts.token },
  });
  if (opts.isCancelled()) {
    return;
  }
  opts.setSession(data.session);
  syncSetupFromSnapshot(data.session, opts);
};

const handleInitialError = (error: unknown, opts: LoadOptions) => {
  if (opts.isCancelled()) {
    return;
  }
  opts.setFatalError(errorMessage(error));
};

const finishInitial = (opts: LoadOptions) => {
  if (opts.isCancelled()) {
    return;
  }
  opts.setBotsLoaded(true);
  opts.restoringRef.current = null;
};

const loadInitial = async (opts: LoadOptions) => {
  try {
    const data = await api("/api/bots", isBotsResponse);
    if (opts.isCancelled()) {
      return;
    }
    const list = data.bots;
    opts.setBots(list);
    opts.setBotsLoaded(true);
    applyBotFallback(list, opts);
    if (opts.token !== null && opts.token !== "") {
      await restoreInitial(opts);
    }
  } catch (error) {
    handleInitialError(error, opts);
  } finally {
    finishInitial(opts);
  }
};

export const useInitialLoadEffect = (opts: DebuggerContext) => {
  useEffect(() => {
    let cancelled = false;
    void loadInitial({ ...opts, isCancelled: () => cancelled });
    return () => {
      cancelled = true;
    };
  }, []);
};

const restoreSessionToken = async (token: string, opts: DebuggerContext) => {
  const { restoringRef } = opts;
  restoringRef.current = token;
  opts.setBusy(true);
  opts.setBusyText(translateCurrent("debugger.busy.restore"));
  try {
    const data = await api("/api/session/restore", isSessionResponse, { method: "POST", body: { state: token } });
    opts.setSession(data.session);
    syncSetupFromSnapshot(data.session, opts);
    opts.setFatalError("");
    opts.setActionError("");
  } catch (error) {
    opts.setFatalError(errorMessage(error));
  } finally {
    opts.setBusy(false);
    opts.setBusyText("");
    restoringRef.current = null;
  }
};

export const useTokenRestoreEffect = (opts: DebuggerContext) => {
  const { token, session, firstTokenEffect: firstTokenRef, restoringRef } = opts;
  useEffect(() => {
    if (firstTokenRef.current) {
      firstTokenRef.current = false;
      return;
    }
    if (token === null || token === "") {
      opts.setSession(null);
      opts.setFatalError("");
      return;
    }
    if (session && token === session.state) {
      return;
    }
    if (restoringRef.current === token) {
      return;
    }
    void restoreSessionToken(token, opts);
  }, [token, session]);
};

export const useParamSyncEffect = (ctx: DebuggerContext) => {
  const { session, actionParam, cardsParam } = ctx;
  useEffect(() => {
    if (!session) {
      return;
    }
    syncPhaseSelection({ ...ctx, session });
  }, [session?.state, actionParam, cardsParam]);
};

export const useAutoCalculateEffect = (ctx: DebuggerContext) => {
  const { session, busy } = ctx;
  const waiting = session?.phase === "bot_action";
  useEffect(() => {
    if (waiting && !busy) {
      void runCommand(ctx, { name: "calculate", body: {}, message: translateCurrent("debugger.busy.calculate") });
    }
  }, [waiting, busy, session?.state]);
};

export const useEnsureSessionEffect = (ctx: DebuggerContext) => {
  const { botsLoaded, session, token, effectiveBot, fatalError } = ctx;
  const idle = botsLoaded && session === null && (token === null || token === "") && fatalError === "";
  useEffect(() => {
    if (idle && effectiveBot !== "") {
      void startSession(ctx, { bot: effectiveBot, first: ctx.firstParam });
    }
  }, [idle, effectiveBot]);
};
