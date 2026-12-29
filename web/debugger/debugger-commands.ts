import { translateCurrent } from "@/lib/i18n/use-t.ts";

import { api, errorMessage, isSessionResponse } from "./debugger-api.ts";
import type { CommandOptions, DebuggerContext } from "./debugger-context.ts";
import type { HistoryMode, SessionResponse, SessionSnapshot } from "./types.ts";

export const applySnapshot = (ctx: DebuggerContext, snap: SessionSnapshot, history: HistoryMode = "push") => {
  const { setSession, setToken, setBotParam, setFirstParam, setActionError, setFormError } = ctx;
  setSession(snap);
  void setToken(snap.state, { history });
  if (snap.bot.name !== "") {
    void setBotParam(snap.bot.name, { history: "replace" });
  }
  void setFirstParam(snap.first_player, { history: "replace" });
  setActionError("");
  setFormError("");
};

const clearSelectionParams = (ctx: DebuggerContext) => {
  void ctx.setActionParam(null, { history: "replace" });
  void ctx.setCardsParam("", { history: "replace" });
};

export const runCommand = async (ctx: DebuggerContext, options: CommandOptions) => {
  const { name, body, message, clearSelection = false, history = "push" } = options;
  if (ctx.busy || ctx.session === null) {
    return;
  }
  ctx.setBusy(true);
  ctx.setBusyText(message);
  ctx.setActionError("");
  try {
    const data = await api(`/api/session/${name}`, isSessionResponse, { method: "POST", body });
    if (clearSelection) {
      clearSelectionParams(ctx);
    }
    applySnapshot(ctx, data.session, history);
  } catch (error) {
    ctx.setActionError(errorMessage(error));
  } finally {
    ctx.setBusy(false);
    ctx.setBusyText("");
  }
};

const startRequest = async (ctx: DebuggerContext, session: SessionSnapshot | null): Promise<SessionResponse> => {
  if (session !== null) {
    return await api("/api/session/hand", isSessionResponse, { method: "POST", body: { cards: ctx.setupHand } });
  }
  return await api("/api/session", isSessionResponse, {
    method: "POST",
    body: { bot: ctx.effectiveBot, hand: ctx.setupHand, first_player: ctx.firstParam },
  });
};

const runStart = async (ctx: DebuggerContext, session: SessionSnapshot | null) => {
  try {
    const data = await startRequest(ctx, session);
    void ctx.setSetupHandParam("", { history: "replace" });
    applySnapshot(ctx, data.session);
  } catch (error) {
    ctx.setFormError(errorMessage(error));
  } finally {
    ctx.setBusy(false);
    ctx.setBusyText("");
  }
};

export const startGame = async (ctx: DebuggerContext) => {
  const { busy, setupHand, effectiveBot, session } = ctx;
  if (busy) {
    return;
  }
  if (setupHand.length !== 6 || !effectiveBot) {
    ctx.setFormError(translateCurrent("debugger.setup.errorPick"));
    return;
  }
  ctx.setBusy(true);
  ctx.setBusyText(
    session ? translateCurrent("debugger.setup.startingRound") : translateCurrent("debugger.setup.startingBot")
  );
  ctx.setFormError("");
  await runStart(ctx, session);
};

export const newGame = async (ctx: DebuggerContext) => {
  if (ctx.busy) {
    return;
  }
  ctx.setBusy(true);
  try {
    await api("/api/session", isSessionResponse, { method: "DELETE" });
  } catch {
    /* ignore */
  }
  ctx.setBusy(false);
  ctx.setSession(null);
  ctx.setFatalError("");
  clearSelectionParams(ctx);
  void ctx.setToken(null, { history: "push" });
  void ctx.setSetupHandParam("", { history: "replace" });
};
