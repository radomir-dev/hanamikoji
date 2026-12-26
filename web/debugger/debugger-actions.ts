import { ACTIONS, CARD_COUNTS } from "../components/cards.tsx";
import { parseCards, parseHand } from "./debugger-api.ts";
import { newGame, runCommand, startGame } from "./debugger-commands.ts";
import type { DebuggerContext } from "./debugger-context.ts";
import { actionPayload, resolveAction } from "./debugger-helpers.ts";
import type { ActionName, Card, DebuggerActions, DebuggerHandlers } from "./types.ts";

export { applySnapshot, newGame, runCommand, startGame } from "./debugger-commands.ts";

const appendHandCard = (value: string, card: Card) => {
  const hand = parseHand(value);
  if (hand.length >= 6) {
    return value;
  }
  const limit = CARD_COUNTS[card] ?? 0;
  if (hand.filter((c) => c === card).length >= limit) {
    return value;
  }
  return [...hand, card].join("");
};

export const addHandCard = (ctx: DebuggerContext, card: Card) => {
  void ctx.setSetupHandParam((value) => appendHandCard(value, card), { history: "replace" });
  ctx.setFormError("");
};

const dropHandCard = (value: string, index: number) => {
  const next = parseHand(value);
  next.splice(index, 1);
  return next.join("");
};

export const removeHandCard = (ctx: DebuggerContext, index: number) => {
  void ctx.setSetupHandParam((value) => dropHandCard(value, index), { history: "replace" });
  ctx.setFormError("");
};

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
    message: direct ? "Wykonuję akcję…" : "Bot odpowiada na ofertę…",
  });
};

const clearCardSelection = (ctx: DebuggerContext) => {
  void ctx.setCardsParam("", { history: "replace" });
  ctx.setActionError("");
};

const pickDrawCard = (ctx: DebuggerContext, card: Card) => {
  void ctx.setDrawParam(card, { history: "replace" });
  ctx.setActionError("");
};

const confirmDraw = (ctx: DebuggerContext) => {
  const draw = ctx.drawParam;
  if (draw !== null && ctx.session !== null && ctx.session.hands.human.includes(draw)) {
    void runCommand(ctx, { name: "draw", body: { card: draw }, message: "Dobieram kartę…" });
  }
};

const pickOffer = (ctx: DebuggerContext, index: number) => {
  void ctx.setOfferParam(index, { history: "replace" });
  ctx.setActionError("");
};

const confirmOffer = (ctx: DebuggerContext) => {
  const offer = ctx.offerParam;
  if (offer !== null) {
    void runCommand(ctx, { name: "choice", body: { choice: offer }, message: "Przetwarzam ofertę…" });
  }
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
  handleConfirmDraw: () => {
    confirmDraw(ctx);
  },
});

const buildSecondaryHandlers = (ctx: DebuggerContext) => ({
  handleCalculateBot: () => {
    void runCommand(ctx, { name: "calculate", body: {}, message: "Bot liczy ruch…" });
  },
  handleConfirmBotDecision: () => {
    void runCommand(ctx, { name: "confirm", body: {}, message: "Wykonuję decyzję bota…" });
  },
  handlePickOffer: (index: number) => {
    pickOffer(ctx, index);
  },
  handleConfirmOffer: () => {
    confirmOffer(ctx);
  },
  handleRevealCard: (card: Card) => {
    void runCommand(ctx, { name: "reveal", body: { card }, message: "Rozliczam rundę…" });
  },
  handleUndo: () => {
    void runCommand(ctx, { name: "undo", body: {}, message: "Cofam ostatni krok…", clearSelection: true });
  },
  handleNewGame: () => {
    void newGame(ctx);
  },
});

const buildHandlers = (ctx: DebuggerContext): DebuggerHandlers => ({
  ...buildPrimaryHandlers(ctx),
  ...buildSecondaryHandlers(ctx),
});

export const createActions = (ctx: DebuggerContext): DebuggerActions => ({
  handleAddHandCard: (card: Card) => {
    addHandCard(ctx, card);
  },
  handleRemoveHandCard: (index: number) => {
    removeHandCard(ctx, index);
  },
  handleStartGame: () => {
    void startGame(ctx);
  },
  handleNewGame: () => {
    void newGame(ctx);
  },
  handleBotChange: (value: string) => {
    void ctx.setBotParam(value, { history: "replace" });
  },
  handleFirstChange: (value: number) => {
    void ctx.setFirstParam(value, { history: "replace" });
  },
  handlers: buildHandlers(ctx),
});
