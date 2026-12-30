import type { Offer } from "@/engine/types.ts";

import { askBot } from "./debug-bot-caller.ts";
import { CommandError } from "./debug-command-error.ts";
import { HUMAN, BOT, trivialOfferChoice } from "./debug-game.ts";
import { applyDecision, settleSession } from "./debug-session-settle.ts";
import { payloadField, payloadRecord } from "./debug-session-types.ts";
import type { SessionHost } from "./debug-session-types.ts";
import type { ActionPayload } from "./types.ts";

const errorText = (error: unknown): string => (error instanceof Error ? error.message : String(error));

export const chooseDrawCommand = (session: SessionHost, payload: unknown): void => {
  if (session.phase !== "bot_draw") {
    throw new CommandError("bot is not drawing right now");
  }
  const card = payloadField(payload, "card");
  try {
    session.game.supplyBotDraw(card);
  } catch (error) {
    throw new CommandError(errorText(error));
  }
  session.record("draw", { card });
};

const offerForResponse = (session: SessionHost): Offer => {
  const { pending } = session.game;
  if (pending === null) {
    return { kind: "gift", cards: [] };
  }
  if (pending.kind === "gift") {
    return { kind: "gift", cards: [...pending.cards] };
  }
  return { kind: "competition", groups: [[...pending.groups[0]], [...pending.groups[1]]] };
};

const isAction = (value: unknown): value is ActionPayload =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const calculateBotCommand = async (session: SessionHost): Promise<void> => {
  if (session.phase !== "bot_action") {
    throw new CommandError("the bot is not waiting to calculate a move");
  }
  session.record("calculate", null);
  const [entry, reply] = await askBot(session, "choose_action", session.game.view(BOT));
  if (reply === null || reply.type !== "action") {
    return;
  }
  entry.result = reply.action;
  session.decision = { kind: "action", action: isAction(reply.action) ? reply.action : {}, entry };
  const name =
    reply.action !== null && typeof reply.action === "object" && "action" in reply.action ? reply.action.action : null;
  if (name === "gift" || name === "competition") {
    applyDecision(session);
  }
};

export const confirmBotCommand = (session: SessionHost): void => {
  if (session.decision === null) {
    throw new CommandError("the bot has no decision to confirm");
  }
  session.record("confirm", null);
  applyDecision(session);
};

const applyHumanAction = (session: SessionHost, action: unknown, name: string | null, hidden: boolean): void => {
  try {
    if (hidden && name !== null) {
      session.game.applyHiddenAction(HUMAN, name);
    } else {
      session.game.applyAction(HUMAN, action);
    }
  } catch (error) {
    throw new CommandError(errorText(error));
  }
};

const isHiddenAction = (name: string | null, data: Record<string, unknown>): boolean =>
  (name === "secret" && !("card" in data)) || (name === "trade_off" && !("cards" in data));

export const submitActionCommand = async (session: SessionHost, payload: unknown): Promise<void> => {
  if (session.phase !== "human_action") {
    throw new CommandError("it is not the human's action right now");
  }
  const action = payloadField(payload, "action");
  const data = payloadRecord(action);
  const name = typeof data.action === "string" ? data.action : null;
  const hidden = isHiddenAction(name, data);
  applyHumanAction(session, action, name, hidden);
  session.record("action", { action: hidden ? { action: name } : action });
  if (!hidden && session.game.pending !== null) {
    await respondToOwnOffer(session);
    return;
  }
  settleSession(session);
};

const respondToOwnOffer = async (session: SessionHost): Promise<void> => {
  if (session.game.pending === null) {
    return;
  }
  if (trivialOfferChoice(session.game.pending) !== null) {
    session.decision = { kind: "choice", choice: 0, forced: true, entry: null };
    return;
  }
  const offer = offerForResponse(session);
  const [entry, reply] = await askBot(session, "respond_offer", session.game.view(BOT), offer);
  if (reply === null || reply.type !== "choice") {
    return;
  }
  entry.result = reply.choice;
  const choice = typeof reply.choice === "number" ? reply.choice : 0;
  session.decision = { kind: "choice", choice, forced: false, entry };
};

export const submitChoiceCommand = (session: SessionHost, payload: unknown): void => {
  if (session.phase !== "human_choice") {
    throw new CommandError("there is no bot offer to answer");
  }
  const choice = payloadField(payload, "choice");
  try {
    session.game.applyChoice(HUMAN, choice);
  } catch (error) {
    throw new CommandError(errorText(error));
  }
  session.record("choice", { choice });
  settleSession(session);
};

export const submitRevealCommand = (session: SessionHost, payload: unknown): void => {
  if (session.phase !== "reveal_secret") {
    throw new CommandError("there is no hidden secret to reveal");
  }
  const card = payloadField(payload, "card");
  try {
    session.game.revealSecret(card);
  } catch (error) {
    throw new CommandError(errorText(error));
  }
  session.record("reveal", { card });
  settleSession(session);
};

export const submitBotHandCommand = (session: SessionHost, payload: unknown): void => {
  if (session.phase !== "setup") {
    throw new CommandError("the bot hand can only be set between rounds");
  }
  const cards = payloadField(payload, "cards");
  try {
    session.game.setupRound(cards);
  } catch (error) {
    throw new CommandError(errorText(error));
  }
  session.record("hand", { cards });
  settleSession(session);
};
