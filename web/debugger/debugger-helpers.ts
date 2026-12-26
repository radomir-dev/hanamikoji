import { ACTIONS, ACTION_ORDER, PHASE_LABELS } from "../components/cards.tsx";
import type { ActiveDebuggerContext, DebuggerContext } from "./debugger-context.ts";
import type { ActionName, ActionPayload, BotOption, Card, Phase, SessionSnapshot, UiState } from "./types.ts";

const ACTIVE_PHASES = new Set<Phase>([
  "bot_draw",
  "bot_action",
  "bot_decision",
  "human_action",
  "human_choice",
  "reveal_secret",
]);

export const isActionName = (value: string | null): value is ActionName =>
  typeof value === "string" && Object.hasOwn(ACTIONS, value);

export const findFallbackBot = (list: BotOption[]): string => {
  const names = list.map((bot) => bot.name);
  return names.includes("buaa_montecarlo") ? "buaa_montecarlo" : (names[0] ?? "");
};

export const syncSetupFromSnapshot = (snap: SessionSnapshot, ctx: DebuggerContext) => {
  if (snap.bot.name !== "") {
    void ctx.setBotParam(snap.bot.name, { history: "replace" });
  }
  void ctx.setFirstParam(snap.first_player, { history: "replace" });
};

export const isActivePhase = (phase: Phase) => ACTIVE_PHASES.has(phase);

export const resolveAction = (session: SessionSnapshot | null, actionParam: string | null): ActionName | null => {
  const available = session === null ? [] : session.available_actions;
  if (isActionName(actionParam) && available.includes(actionParam)) {
    return actionParam;
  }
  return ACTION_ORDER.filter(isActionName).find((name) => available.includes(name)) ?? null;
};

export const actionPayload = (name: ActionName, cards: Card[]): ActionPayload | null => {
  const hidden = (name === "secret" || name === "trade_off") && cards.length === 0;
  if (hidden) {
    return { action: name };
  }
  if (cards.length !== ACTIONS[name].needs) {
    return null;
  }
  if (name === "secret") {
    return { action: "secret", card: cards[0] ?? null };
  }
  if (name === "competition") {
    return { action: "competition", groups: [cards.slice(0, 2), cards.slice(2, 4)] };
  }
  return { action: name, cards: [...cards] };
};

const handleInactiveOrInvalid = (ctx: ActiveDebuggerContext) => {
  const { session, actionParam, cardsParam } = ctx;
  if (session.phase !== "human_action") {
    if (actionParam !== null && actionParam !== "") {
      void ctx.setActionParam(null, { history: "replace" });
    }
    if (cardsParam !== "") {
      void ctx.setCardsParam("", { history: "replace" });
    }
    return true;
  }
  const invalid =
    actionParam !== null &&
    actionParam !== "" &&
    (!isActionName(actionParam) || !session.available_actions.includes(actionParam));
  if (invalid) {
    void ctx.setActionParam(null, { history: "replace" });
    void ctx.setCardsParam("", { history: "replace" });
    return true;
  }
  return false;
};

const syncHumanAction = (ctx: ActiveDebuggerContext) => {
  const { session, actionParam, selectedCards } = ctx;
  if (actionParam === null || actionParam === "") {
    const fallback = ACTION_ORDER.filter(isActionName).find((name) => session.available_actions.includes(name));
    if (fallback !== undefined) {
      void ctx.setActionParam(fallback, { history: "replace" });
    }
    return;
  }
  if (isActionName(actionParam) && selectedCards.length > ACTIONS[actionParam].needs) {
    void ctx.setCardsParam("", { history: "replace" });
  }
};

export const syncPhaseSelection = (ctx: ActiveDebuggerContext) => {
  if (handleInactiveOrInvalid(ctx)) {
    return;
  }
  syncHumanAction(ctx);
};

export const syncOfferAndDraw = (ctx: ActiveDebuggerContext) => {
  const { session, offerParam, drawParam } = ctx;
  const { phase } = session;
  if (phase !== "human_choice" && offerParam !== null) {
    void ctx.setOfferParam(null, { history: "replace" });
  }
  if (phase !== "bot_draw" && drawParam !== null) {
    void ctx.setDrawParam(null, { history: "replace" });
  }
};

export const phaseStatus = (session: SessionSnapshot, busy: boolean): string => {
  const { phase } = session;
  if ((phase === "bot_draw" || phase === "bot_action") && busy) {
    return "Bot myśli";
  }
  const label = PHASE_LABELS[phase];
  return label === undefined || label === "" ? phase : label;
};

export const buildUi = (ctx: DebuggerContext): UiState => ({
  selectedAction: ctx.actionParam,
  selectedCards: ctx.selectedCards,
  offerChoice: ctx.offerParam,
  drawChoice: ctx.drawParam,
  busy: ctx.busy,
  busyText: ctx.busyText,
  actionError: ctx.actionError,
});
