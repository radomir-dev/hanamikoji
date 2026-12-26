import { useEffect } from "react";

import { api } from "./debugger-api.js";
import { findFallbackBot, syncOfferAndDraw, syncPhaseSelection, syncSetupFromSnapshot } from "./debugger-helpers.js";

const applyBotFallback = (list, opts) => {
  if (opts.botParam) {
    return;
  }
  const fallback = findFallbackBot(list);
  if (fallback) {
    opts.setBotParam(fallback, { history: "replace" });
  }
};

const restoreInitial = async (opts) => {
  opts.restoringRef.current = opts.token;
  const data = await api("/api/session/restore", { method: "POST", body: { state: opts.token } });
  if (opts.isCancelled()) {
    return;
  }
  opts.setSession(data.session);
  syncSetupFromSnapshot(data.session, opts);
};

const handleInitialError = (error, opts) => {
  if (opts.isCancelled()) {
    return;
  }
  if (opts.token) {
    opts.setFatalError(error.message);
  } else {
    opts.setFormError(error.message);
  }
};

const finishInitial = (opts) => {
  if (opts.isCancelled()) {
    return;
  }
  opts.setBotsLoaded(true);
  opts.restoringRef.current = null;
};

const loadInitial = async (opts) => {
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
};

export const useInitialLoadEffect = (opts) => {
  useEffect(() => {
    let cancelled = false;
    loadInitial({ ...opts, isCancelled: () => cancelled });
    return () => {
      cancelled = true;
    };
  }, []);
};

const restoreSessionToken = (token, opts) => {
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
};

export const useTokenRestoreEffect = (opts) => {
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
};

export const useParamSyncEffect = (ctx) => {
  const { session, actionParam, cardsParam, offerParam, drawParam } = ctx;
  useEffect(() => {
    if (!session) {
      return;
    }
    syncPhaseSelection(ctx);
    syncOfferAndDraw(ctx);
  }, [session?.state, actionParam, cardsParam, offerParam, drawParam]);
};
