import { translateCurrent } from "@/lib/i18n/use-t.ts";

import { api, errorMessage, isSessionResponse } from "./debugger-api.ts";
import type { CommandOptions, DebuggerContext } from "./debugger-context.ts";
import type { HistoryMode, SessionSnapshot } from "./types.ts";

export const applySnapshot = (ctx: DebuggerContext, snap: SessionSnapshot, history: HistoryMode = "push") => {
  const { setSession, setToken, setBotParam, setFirstParam, setActionError } = ctx;
  setSession(snap);
  void setToken(snap.state, { history });
  if (snap.bot.name !== "") {
    void setBotParam(snap.bot.name, { history: "replace" });
  }
  void setFirstParam(snap.match_first_player, { history: "replace" });
  setActionError("");
};

const clearSelectionParams = (ctx: DebuggerContext) => {
  void ctx.setActionParam(null, { history: "replace" });
  void ctx.setCardsParam("", { history: "replace" });
};

const releaseBusy = (ctx: DebuggerContext) => {
  ctx.setBusy(false);
  ctx.setBusyText("");
};

export const runCommand = async (ctx: DebuggerContext, options: CommandOptions): Promise<boolean> => {
  const { name, body, message, clearSelection = false, history = "push" } = options;
  if (ctx.busy || ctx.session === null) {
    return false;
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
    return true;
  } catch (error) {
    ctx.setActionError(errorMessage(error));
    return false;
  } finally {
    releaseBusy(ctx);
  }
};

export interface SessionSetup {
  bot: string;
  first: number;
  history?: HistoryMode;
}

export const startSession = async (ctx: DebuggerContext, setup: SessionSetup) => {
  const { bot, first, history = "replace" } = setup;
  if (bot === "") {
    return;
  }
  try {
    const data = await api("/api/session", isSessionResponse, {
      method: "POST",
      body: { bot, first_player: first },
    });
    clearSelectionParams(ctx);
    applySnapshot(ctx, data.session, history);
  } catch (error) {
    ctx.setFatalError(errorMessage(error));
  }
};

export const startRound = async (ctx: DebuggerContext) => {
  if (ctx.setupHand.length !== 6) {
    return;
  }
  const started = await runCommand(ctx, {
    name: "hand",
    body: { cards: ctx.setupHand },
    message: translateCurrent("debugger.setup.startingRound"),
  });
  if (started) {
    void ctx.setSetupHandParam("", { history: "replace" });
  }
};

export const newGame = async (ctx: DebuggerContext) => {
  ctx.setFatalError("");
  void ctx.setSetupHandParam("", { history: "replace" });
  await startSession(ctx, { bot: ctx.effectiveBot, first: ctx.firstParam, history: "push" });
};
