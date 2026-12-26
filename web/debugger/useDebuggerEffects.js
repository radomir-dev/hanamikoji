import { useEffect } from "react";

import { api } from "./debuggerApi.js";
import { findFallbackBot, syncOfferAndDraw, syncPhaseSelection, syncSetupFromSnapshot } from "./debuggerHelpers.js";

function applyBotFallback(list, opts) {
  if (opts.botParam) {
    return;
  }
  const fallback = findFallbackBot(list);
  if (fallback) {
    opts.setBotParam(fallback, { history: "replace" });
  }
}

async function restoreInitial(opts) {
  opts.restoringRef.current = opts.token;
  const data = await api("/api/session/restore", { method: "POST", body: { state: opts.token } });
  if (opts.isCancelled()) {
    return;
  }
  opts.setSession(data.session);
  syncSetupFromSnapshot(data.session, opts);
}

function handleInitialError(error, opts) {
  if (opts.isCancelled()) {
    return;
  }
  if (opts.token) {
    opts.setFatalError(error.message);
  } else {
    opts.setFormError(error.message);
  }
}

function finishInitial(opts) {
  if (opts.isCancelled()) {
    return;
  }
  opts.setBotsLoaded(true);
  opts.restoringRef.current = null;
}

async function loadInitial(opts) {
  try {
    const data = await api("/api/bots");
    if (opts.isCancelled()) {
      return;
    }
    const list = data.bots;
    opts.setBots(list);
    opts.setBotsLoaded(true);
    applyBotFallback(list, opts);
    if (opts.token) {
      await restoreInitial(opts);
    }
  } catch (error) {
    handleInitialError(error, opts);
  } finally {
    finishInitial(opts);
  }
}

export function useInitialLoadEffect(opts) {
  useEffect(() => {
    let cancelled = false;
    loadInitial({ ...opts, isCancelled: () => cancelled });
    return () => {
      cancelled = true;
    };
  }, []);
}

function restoreSessionToken(token, opts) {
  const { restoringRef } = opts;
  restoringRef.current = token;
  opts.setBusy(true);
  opts.setBusyText("Odtwarzam stan…");
  api("/api/session/restore", { method: "POST", body: { state: token } })
    .then((data) => {
      opts.setSession(data.session);
      syncSetupFromSnapshot(data.session, opts);
      opts.setFatalError("");
      opts.setActionError("");
    })
    .catch((error) => opts.setFatalError(error.message))
    .finally(() => {
      opts.setBusy(false);
      opts.setBusyText("");
      restoringRef.current = null;
    });
}

export function useTokenRestoreEffect(opts) {
  const { token, session, firstTokenEffect: firstTokenRef, restoringRef } = opts;
  useEffect(() => {
    if (firstTokenRef.current) {
      firstTokenRef.current = false;
      return;
    }
    if (!token) {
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
    restoreSessionToken(token, opts);
  }, [token, session]);
}

export function useParamSyncEffect(ctx) {
  const { session, actionParam, cardsParam, offerParam, drawParam } = ctx;
  useEffect(() => {
    if (!session) {
      return;
    }
    syncPhaseSelection(ctx);
    syncOfferAndDraw(ctx);
  }, [session?.state, actionParam, cardsParam, offerParam, drawParam]);
}
