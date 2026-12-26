import { ACTIONS, CARD_COUNTS } from "../components/cards.jsx";
import { api, parseCards, parseHand } from "./debuggerApi.js";
import { actionPayload, isActivePhase, resolveAction } from "./debuggerHelpers.js";

export function applySnapshot(ctx, snap, history = "push") {
  const { setSession, setToken, setBotParam, setFirstParam, setActionError, setFormError } = ctx;
  setSession(snap);
  setToken(snap.state, { history });
  if (snap.bot?.name) setBotParam(snap.bot.name, { history: "replace" });
  setFirstParam(snap.first_player, { history: "replace" });
  setActionError("");
  setFormError("");
}

function clearSelectionParams(ctx) {
  ctx.setActionParam(null, { history: "replace" });
  ctx.setCardsParam("", { history: "replace" });
  ctx.setOfferParam(null, { history: "replace" });
  ctx.setDrawParam(null, { history: "replace" });
}

export async function runCommand(ctx, options) {
  const { name, body, message, clearSelection = false, history = "push" } = options;
  if (ctx.busy || !ctx.session) return;
  ctx.setBusy(true);
  ctx.setBusyText(message);
  ctx.setActionError("");
  try {
    const data = await api(`/api/session/${name}`, { method: "POST", body });
    if (clearSelection) clearSelectionParams(ctx);
    applySnapshot(ctx, data.session, history);
  } catch (error) {
    ctx.setActionError(error.message);
  } finally {
    ctx.setBusy(false);
    ctx.setBusyText("");
  }
}

async function startRequest(ctx, session) {
  if (session) {
    return api("/api/session/hand", { method: "POST", body: { cards: ctx.setupHand } });
  }
  return api("/api/session", {
    method: "POST",
    body: { bot: ctx.effectiveBot, hand: ctx.setupHand, first_player: ctx.firstParam },
  });
}

export async function startGame(ctx) {
  const { busy, setupHand, effectiveBot, session } = ctx;
  if (busy) return;
  if (setupHand.length !== 6 || !effectiveBot) {
    ctx.setFormError("Wybierz bota i dokładnie 6 kart.");
    return;
  }
  ctx.setBusy(true);
  ctx.setBusyText(session ? "Zaczynam rundę…" : "Uruchamiam bota…");
  ctx.setFormError("");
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
}

export async function newGame(ctx) {
  const { busy, session } = ctx;
  if (busy) return;
  if (isActivePhase(session?.phase) && !window.confirm("Porzucić trwającą partię i ustawić nową?")) return;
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
}

function appendHandCard(value, card) {
  const hand = parseHand(value);
  if (hand.length >= 6) return value;
  if (hand.filter((c) => c === card).length >= CARD_COUNTS[card]) return value;
  return [...hand, card].join("");
}

export function addHandCard(ctx, card) {
  ctx.setSetupHandParam((value) => appendHandCard(value, card), { history: "replace" });
  ctx.setFormError("");
}

function dropHandCard(value, index) {
  const next = parseHand(value);
  next.splice(index, 1);
  return next.join("");
}

export function removeHandCard(ctx, index) {
  ctx.setSetupHandParam((value) => dropHandCard(value, index), { history: "replace" });
  ctx.setFormError("");
}

export function pickAction(ctx, name) {
  const { session } = ctx;
  if (!session || session.phase !== "human_action" || !session.available_actions.includes(name)) return;
  ctx.setActionParam(name, { history: "replace" });
  ctx.setCardsParam("", { history: "replace" });
  ctx.setActionError("");
}

function appendSelectedCard(value, card, options) {
  const cards = parseCards(value);
  const picked = cards.filter((c) => c === card).length;
  if (cards.length >= ACTIONS[options.name].needs || picked >= options.inPool) return value;
  return [...cards, card].join(",");
}

export function addCard(ctx, card) {
  const { session } = ctx;
  if (!session || session.phase !== "human_action") return;
  const name = resolveAction(session, ctx.actionParam);
  if (!ACTIONS[name]) return;
  const inPool = session.hands.human.filter((c) => c === card).length;
  ctx.setCardsParam((value) => appendSelectedCard(value, card, { name, inPool }), { history: "replace" });
  ctx.setActionError("");
}

function dropSelectedCard(value, index) {
  const next = parseCards(value);
  next.splice(index, 1);
  return next.join(",");
}

export function removeSelected(ctx, index) {
  ctx.setCardsParam((value) => dropSelectedCard(value, index), { history: "replace" });
}

export function submitAction(ctx) {
  const { session, actionParam, selectedCards } = ctx;
  const name = resolveAction(session, actionParam);
  if (!session || session.phase !== "human_action" || !name) return;
  const action = actionPayload(name, selectedCards);
  if (!action) return;
  const direct = name === "secret" || name === "trade_off";
  runCommand(ctx, {
    name: "action",
    body: { action },
    message: direct ? "Wykonuję akcję…" : "Bot odpowiada na ofertę…",
  });
}

function clearCardSelection(ctx) {
  ctx.setCardsParam("", { history: "replace" });
  ctx.setActionError("");
}

function pickDrawCard(ctx, card) {
  ctx.setDrawParam(card, { history: "replace" });
  ctx.setActionError("");
}

function confirmDraw(ctx) {
  if (ctx.drawParam !== null && ctx.session?.hands.human.includes(ctx.drawParam)) {
    runCommand(ctx, { name: "draw", body: { card: ctx.drawParam }, message: "Dobieram kartę…" });
  }
}

function pickOffer(ctx, index) {
  ctx.setOfferParam(index, { history: "replace" });
  ctx.setActionError("");
}

function confirmOffer(ctx) {
  if (ctx.offerParam !== null) {
    runCommand(ctx, { name: "choice", body: { choice: ctx.offerParam }, message: "Przetwarzam ofertę…" });
  }
}

function buildHandlers(ctx) {
  return {
    onPickAction: (name) => pickAction(ctx, name),
    onAddCard: (card) => addCard(ctx, card),
    onRemoveSelected: (index) => removeSelected(ctx, index),
    onClearSelection: () => clearCardSelection(ctx),
    onSubmitAction: () => submitAction(ctx),
    onDrawCard: (card) => pickDrawCard(ctx, card),
    onConfirmDraw: () => confirmDraw(ctx),
    onCalculateBot: () => runCommand(ctx, { name: "calculate", body: {}, message: "Bot liczy ruch…" }),
    onPickOffer: (index) => pickOffer(ctx, index),
    onConfirmOffer: () => confirmOffer(ctx),
    onRevealCard: (card) => runCommand(ctx, { name: "reveal", body: { card }, message: "Rozliczam rundę…" }),
    onUndo: () => runCommand(ctx, { name: "undo", body: {}, message: "Cofam ostatni krok…", clearSelection: true }),
    onNewGame: () => newGame(ctx),
  };
}

export function createActions(ctx) {
  return {
    addHandCard: (card) => addHandCard(ctx, card),
    removeHandCard: (index) => removeHandCard(ctx, index),
    startGame: () => startGame(ctx),
    newGame: () => newGame(ctx),
    onBotChange: (value) => ctx.setBotParam(value, { history: "replace" }),
    onFirstChange: (value) => ctx.setFirstParam(value, { history: "replace" }),
    handlers: buildHandlers(ctx),
  };
}
