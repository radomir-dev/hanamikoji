import { api } from "./debugger-api.js";
import { isActivePhase } from "./debugger-helpers.js";

export const applySnapshot = (ctx, snap, history = "push") => {
  const { setSession, setToken, setBotParam, setFirstParam, setActionError, setFormError } = ctx;
  setSession(snap);
  setToken(snap.state, { history });
  if (snap.bot?.name) {
    setBotParam(snap.bot.name, { history: "replace" });
  }
  setFirstParam(snap.first_player, { history: "replace" });
  setActionError("");
  setFormError("");
};

const clearSelectionParams = (ctx) => {
  ctx.setActionParam(null, { history: "replace" });
  ctx.setCardsParam("", { history: "replace" });
  ctx.setOfferParam(null, { history: "replace" });
  ctx.setDrawParam(null, { history: "replace" });
};

export const runCommand = async (ctx, options) => {
  const { name, body, message, clearSelection = false, history = "push" } = options;
  if (ctx.busy || !ctx.session) {
    return;
  }
  ctx.setBusy(true);
  ctx.setBusyText(message);
  ctx.setActionError("");
  try {
    const data = await api(`/api/session/${name}`, { method: "POST", body });
    if (clearSelection) {
      clearSelectionParams(ctx);
    }
    applySnapshot(ctx, data.session, history);
  } catch (error) {
    ctx.setActionError(error.message);
  } finally {
    ctx.setBusy(false);
    ctx.setBusyText("");
  }
};

const startRequest = (ctx, session) => {
  if (session) {
    return api("/api/session/hand", { method: "POST", body: { cards: ctx.setupHand } });
  }
  return api("/api/session", {
    method: "POST",
    body: { bot: ctx.effectiveBot, hand: ctx.setupHand, first_player: ctx.firstParam },
  });
};

const runStart = async (ctx, session) => {
  try {
    const data = await startRequest(ctx, session);
    ctx.setSetupHandParam("", { history: "replace" });
    applySnapshot(ctx, data.session);
  } catch (error) {
    ctx.setFormError(error.message);
  } finally {
    ctx.setBusy(false);
    ctx.setBusyText("");
  }
};

export const startGame = async (ctx) => {
  const { busy, setupHand, effectiveBot, session } = ctx;
  if (busy) {
    return;
  }
  if (setupHand.length !== 6 || !effectiveBot) {
    ctx.setFormError("Wybierz bota i dokładnie 6 kart.");
    return;
  }
  ctx.setBusy(true);
  ctx.setBusyText(session ? "Zaczynam rundę…" : "Uruchamiam bota…");
  ctx.setFormError("");
  await runStart(ctx, session);
};

export const newGame = async (ctx) => {
  const { busy, session } = ctx;
  if (busy) {
    return;
  }
  if (isActivePhase(session?.phase) && !window.confirm("Porzucić trwającą partię i ustawić nową?")) {
    return;
  }
  ctx.setBusy(true);
  try {
    await api("/api/session", { method: "DELETE" });
  } catch {
    /* ignore */
  }
  ctx.setBusy(false);
  ctx.setSession(null);
  ctx.setFatalError("");
  clearSelectionParams(ctx);
  ctx.setToken(null, { history: "push" });
  ctx.setSetupHandParam("", { history: "replace" });
};
