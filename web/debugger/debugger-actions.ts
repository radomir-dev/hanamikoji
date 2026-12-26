import { ACTIONS, CARD_COUNTS } from "../components/cards.tsx";
import { parseCards, parseHand } from "./debugger-api.ts";
import { newGame, runCommand, startGame } from "./debugger-commands.ts";
import { actionPayload, resolveAction } from "./debugger-helpers.ts";

export { applySnapshot, newGame, runCommand, startGame } from "./debugger-commands.ts";

const appendHandCard = (value, card) => {
  const hand = parseHand(value);
  if (hand.length >= 6) {
    return value;
  }
  if (hand.filter((c) => c === card).length >= CARD_COUNTS[card]) {
    return value;
  }
  return [...hand, card].join("");
};

export const addHandCard = (ctx, card) => {
  ctx.setSetupHandParam((value) => appendHandCard(value, card), { history: "replace" });
  ctx.setFormError("");
};

const dropHandCard = (value, index) => {
  const next = parseHand(value);
  next.splice(index, 1);
  return next.join("");
};

export const removeHandCard = (ctx, index) => {
  ctx.setSetupHandParam((value) => dropHandCard(value, index), { history: "replace" });
  ctx.setFormError("");
};

export const pickAction = (ctx, name) => {
  const { session } = ctx;
  if (!session || session.phase !== "human_action" || !session.available_actions.includes(name)) {
    return;
  }
  ctx.setActionParam(name, { history: "replace" });
  ctx.setCardsParam("", { history: "replace" });
  ctx.setActionError("");
};

const appendSelectedCard = (value, card, options) => {
  const cards = parseCards(value);
  const picked = cards.filter((c) => c === card).length;
  if (cards.length >= ACTIONS[options.name].needs || picked >= options.inPool) {
    return value;
  }
  return [...cards, card].join(",");
};

export const addCard = (ctx, card) => {
  const { session } = ctx;
  if (!session || session.phase !== "human_action") {
    return;
  }
  const name = resolveAction(session, ctx.actionParam);
  if (!ACTIONS[name]) {
    return;
  }
  const inPool = session.hands.human.filter((c) => c === card).length;
  ctx.setCardsParam((value) => appendSelectedCard(value, card, { name, inPool }), { history: "replace" });
  ctx.setActionError("");
};

const dropSelectedCard = (value, index) => {
  const next = parseCards(value);
  next.splice(index, 1);
  return next.join(",");
};

export const removeSelected = (ctx, index) => {
  ctx.setCardsParam((value) => dropSelectedCard(value, index), { history: "replace" });
};

export const submitAction = (ctx) => {
  const { session, actionParam, selectedCards } = ctx;
  const name = resolveAction(session, actionParam);
  if (!session || session.phase !== "human_action" || !name) {
    return;
  }
  const action = actionPayload(name, selectedCards);
  if (!action) {
    return;
  }
  const direct = name === "secret" || name === "trade_off";
  runCommand(ctx, {
    name: "action",
    body: { action },
    message: direct ? "Wykonuję akcję…" : "Bot odpowiada na ofertę…",
  });
};

const clearCardSelection = (ctx) => {
  ctx.setCardsParam("", { history: "replace" });
  ctx.setActionError("");
};

const pickDrawCard = (ctx, card) => {
  ctx.setDrawParam(card, { history: "replace" });
  ctx.setActionError("");
};

const confirmDraw = (ctx) => {
  if (ctx.drawParam !== null && ctx.session?.hands.human.includes(ctx.drawParam)) {
    runCommand(ctx, { name: "draw", body: { card: ctx.drawParam }, message: "Dobieram kartę…" });
  }
};

const pickOffer = (ctx, index) => {
  ctx.setOfferParam(index, { history: "replace" });
  ctx.setActionError("");
};

const confirmOffer = (ctx) => {
  if (ctx.offerParam !== null) {
    runCommand(ctx, { name: "choice", body: { choice: ctx.offerParam }, message: "Przetwarzam ofertę…" });
  }
};

const buildHandlers = (ctx) => ({
  handlePickAction: (name) => pickAction(ctx, name),
  handleAddCard: (card) => addCard(ctx, card),
  handleRemoveSelected: (index) => removeSelected(ctx, index),
  handleClearSelection: () => clearCardSelection(ctx),
  handleSubmitAction: () => submitAction(ctx),
  handleDrawCard: (card) => pickDrawCard(ctx, card),
  handleConfirmDraw: () => confirmDraw(ctx),
  handleCalculateBot: () => runCommand(ctx, { name: "calculate", body: {}, message: "Bot liczy ruch…" }),
  handlePickOffer: (index) => pickOffer(ctx, index),
  handleConfirmOffer: () => confirmOffer(ctx),
  handleRevealCard: (card) => runCommand(ctx, { name: "reveal", body: { card }, message: "Rozliczam rundę…" }),
  handleUndo: () => runCommand(ctx, { name: "undo", body: {}, message: "Cofam ostatni krok…", clearSelection: true }),
  handleNewGame: () => newGame(ctx),
});

export const createActions = (ctx) => ({
  handleAddHandCard: (card) => addHandCard(ctx, card),
  handleRemoveHandCard: (index) => removeHandCard(ctx, index),
  handleStartGame: () => startGame(ctx),
  handleNewGame: () => newGame(ctx),
  handleBotChange: (value) => ctx.setBotParam(value, { history: "replace" }),
  handleFirstChange: (value) => ctx.setFirstParam(value, { history: "replace" }),
  handlers: buildHandlers(ctx),
});
