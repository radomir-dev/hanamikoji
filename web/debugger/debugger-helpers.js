import { ACTIONS, ACTION_ORDER, PHASE_LABELS } from "../components/cards.jsx";

const ACTIVE_PHASES = new Set(["bot_draw", "bot_action", "human_action", "human_choice", "reveal_secret"]);

export const findFallbackBot = (list) => {
  const names = list.map((bot) => bot.name);
  return names.includes("buaa_montecarlo") ? "buaa_montecarlo" : names[0] || "";
};

export const syncSetupFromSnapshot = (snap, ctx) => {
  if (snap.bot?.name) {
    ctx.setBotParam(snap.bot.name, { history: "replace" });
  }
  ctx.setFirstParam(snap.first_player, { history: "replace" });
};

export const isActivePhase = (phase) => ACTIVE_PHASES.has(phase);

export const resolveAction = (session, actionParam) => {
  if (ACTIONS[actionParam] && session?.available_actions.includes(actionParam)) {
    return actionParam;
  }
  return ACTION_ORDER.find((name) => session?.available_actions.includes(name)) || null;
};

export const actionPayload = (name, cards) => {
  const hidden = (name === "secret" || name === "trade_off") && cards.length === 0;
  if (hidden) {
    return { action: name };
  }
  if (cards.length !== ACTIONS[name].needs) {
    return null;
  }
  if (name === "secret") {
    return { action: "secret", card: cards[0] };
  }
  if (name === "competition") {
    return { action: "competition", groups: [cards.slice(0, 2), cards.slice(2, 4)] };
  }
  return { action: name, cards: [...cards] };
};

const handleInactiveOrInvalid = (ctx) => {
  const { session, actionParam, cardsParam } = ctx;
  if (session.phase !== "human_action") {
    if (actionParam) {
      ctx.setActionParam(null, { history: "replace" });
    }
    if (cardsParam) {
      ctx.setCardsParam("", { history: "replace" });
    }
    return true;
  }
  if (actionParam && !session.available_actions.includes(actionParam)) {
    ctx.setActionParam(null, { history: "replace" });
    ctx.setCardsParam("", { history: "replace" });
    return true;
  }
  return false;
};

const syncHumanAction = (ctx) => {
  const { session, actionParam, selectedCards } = ctx;
  if (!actionParam) {
    const fallback = ACTION_ORDER.find((name) => session.available_actions.includes(name));
    if (fallback) {
      ctx.setActionParam(fallback, { history: "replace" });
    }
    return;
  }
  if (ACTIONS[actionParam] && selectedCards.length > ACTIONS[actionParam].needs) {
    ctx.setCardsParam("", { history: "replace" });
  }
};

export const syncPhaseSelection = (ctx) => {
  if (handleInactiveOrInvalid(ctx)) {
    return;
  }
  syncHumanAction(ctx);
};

export const syncOfferAndDraw = (ctx) => {
  const { session, offerParam, drawParam } = ctx;
  const { phase } = session;
  if (phase !== "human_choice" && offerParam !== null) {
    ctx.setOfferParam(null, { history: "replace" });
  }
  if (phase !== "bot_draw" && drawParam !== null) {
    ctx.setDrawParam(null, { history: "replace" });
  }
};

export const phaseStatus = (session, busy) => {
  const { phase } = session;
  if ((phase === "bot_draw" || phase === "bot_action") && busy) {
    return "Bot myśli";
  }
  return PHASE_LABELS[phase] || phase;
};

export const buildUi = (ctx) => ({
  selectedAction: ctx.actionParam,
  selectedCards: ctx.selectedCards,
  offerChoice: ctx.offerParam,
  drawChoice: ctx.drawParam,
  busy: ctx.busy,
  busyText: ctx.busyText,
  actionError: ctx.actionError,
});
