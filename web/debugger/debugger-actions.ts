import { translateCurrent } from "@/lib/i18n/use-t.ts";

import { ACTIONS } from "../components/cards.tsx";
import { parseCards } from "./debugger-api.ts";
import { runCommand } from "./debugger-commands.ts";
import type { DebuggerContext } from "./debugger-context.ts";
import { actionPayload, resolveAction } from "./debugger-helpers.ts";
import { buildSetupHandlers } from "./debugger-setup-actions.ts";
import type { ActionName, Card, DebuggerActions, DebuggerHandlers } from "./types.ts";

export const pickAction = (ctx: DebuggerContext, name: ActionName) => {
  const { session } = ctx;
  if (session === null || session.phase !== "human_action" || !session.available_actions.includes(name)) {
    return;
  }
  void ctx.setActionParam(name, { history: "replace" });
  void ctx.setCardsParam("", { history: "replace" });
  ctx.setActionError("");
};

const appendSelectedCard = (value: string, card: Card, options: { name: ActionName; inPool: number }) => {
  const cards = parseCards(value);
  const picked = cards.filter((c) => c === card).length;
  if (ACTIONS[options.name].needs === 1 && options.inPool > 0) {
    return String(card);
  }
  if (cards.length >= ACTIONS[options.name].needs || picked >= options.inPool) {
    return value;
  }
  return [...cards, card].join(",");
};

export const addCard = (ctx: DebuggerContext, card: Card) => {
  const { session } = ctx;
  if (session === null || session.phase !== "human_action") {
    return;
  }
  const name = resolveAction(session, ctx.actionParam);
  if (name === null) {
    return;
  }
  const inPool = session.hands.human.filter((c) => c === card).length;
  void ctx.setCardsParam((value) => appendSelectedCard(value, card, { name, inPool }), { history: "replace" });
  ctx.setActionError("");
};

const dropSelectedCard = (value: string, index: number) => {
  const next = parseCards(value);
  next.splice(index, 1);
  return next.join(",");
};

export const removeSelected = (ctx: DebuggerContext, index: number) => {
  void ctx.setCardsParam((value) => dropSelectedCard(value, index), { history: "replace" });
};

export const submitAction = (ctx: DebuggerContext) => {
  const { session, actionParam, selectedCards } = ctx;
  const name = resolveAction(session, actionParam);
  if (session === null || session.phase !== "human_action" || name === null) {
    return;
  }
  const action = actionPayload(name, selectedCards);
  if (action === null) {
    return;
  }
  const direct = name === "secret" || name === "trade_off";
  void runCommand(ctx, {
    name: "action",
    body: { action },
    message: direct ? translateCurrent("debugger.busy.action") : translateCurrent("debugger.busy.respond"),
  });
};

const clearCardSelection = (ctx: DebuggerContext) => {
  void ctx.setCardsParam("", { history: "replace" });
  ctx.setActionError("");
};

const pickDrawCard = (ctx: DebuggerContext, card: Card) => {
  if (ctx.session !== null && ctx.session.hands.human.includes(card)) {
    void runCommand(ctx, { name: "draw", body: { card }, message: translateCurrent("debugger.busy.draw") });
  }
};

const pickOffer = (ctx: DebuggerContext, index: number) => {
  void runCommand(ctx, { name: "choice", body: { choice: index }, message: translateCurrent("debugger.busy.offer") });
};

const buildPrimaryHandlers = (ctx: DebuggerContext) => ({
  handlePickAction: (name: ActionName) => {
    pickAction(ctx, name);
  },
  handleAddCard: (card: Card) => {
    addCard(ctx, card);
  },
  handleRemoveSelected: (index: number) => {
    removeSelected(ctx, index);
  },
  handleClearSelection: () => {
    clearCardSelection(ctx);
  },
  handleSubmitAction: () => {
    submitAction(ctx);
  },
  handleDrawCard: (card: Card) => {
    pickDrawCard(ctx, card);
  },
});

const buildSecondaryHandlers = (ctx: DebuggerContext) => ({
  handleCalculateBot: () => {
    void runCommand(ctx, { name: "calculate", body: {}, message: translateCurrent("debugger.busy.calculate") });
  },
  handleConfirmBotDecision: () => {
    void runCommand(ctx, { name: "confirm", body: {}, message: translateCurrent("debugger.busy.confirm") });
  },
  handlePickOffer: (index: number) => {
    pickOffer(ctx, index);
  },
  handleRevealCard: (card: Card) => {
    void runCommand(ctx, { name: "reveal", body: { card }, message: translateCurrent("debugger.busy.reveal") });
  },
  handleUndo: () => {
    void runCommand(ctx, {
      name: "undo",
      body: {},
      message: translateCurrent("debugger.busy.undo"),
      clearSelection: true,
    });
  },
});

const buildHandlers = (ctx: DebuggerContext): DebuggerHandlers => ({
  ...buildPrimaryHandlers(ctx),
  ...buildSecondaryHandlers(ctx),
  ...buildSetupHandlers(ctx),
});

export const createActions = (ctx: DebuggerContext): DebuggerActions => {
  const handlers = buildHandlers(ctx);
  return { handleNewGame: handlers.handleNewGame, handlers };
};
