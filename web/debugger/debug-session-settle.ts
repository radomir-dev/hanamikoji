import type { ActionName } from "@/engine/types.ts";

import { HUMAN, trivialOfferChoice } from "./debug-game.ts";
import type { BotLogEntry, DecisionRecord, SessionHost } from "./debug-session-types.ts";

const AUTO_ACTION_NOTICE = "Automatycznie wykonano jedyną dostępną akcję przeciwnika.";
const ACTION_NAMES: ActionName[] = ["secret", "trade_off", "gift", "competition"];

const settleGame = (session: SessionHost): string | null => {
  let notice: string | null = null;
  while (
    session.game.winner === null &&
    session.game.waiting.kind === "action" &&
    session.game.waiting.seat === HUMAN
  ) {
    const available = ACTION_NAMES.filter((name) => !session.game.used[HUMAN].has(name)).toSorted();
    if (available.length !== 1) {
      break;
    }
    const [only] = available;
    if (only !== "secret" && only !== "trade_off") {
      break;
    }
    session.game.applyHiddenAction(HUMAN, only);
    notice = AUTO_ACTION_NOTICE;
  }
  return notice;
};

export const settleSession = (session: SessionHost): void => {
  if (session.error !== null) {
    return;
  }
  const notice = settleGame(session);
  if (notice !== null) {
    session.notice = notice;
  }
  if (session.game.winner !== null) {
    session.finishGame();
  }
  const forced = session.game.waiting.kind === "choice" && session.game.waiting.seat === HUMAN;
  if (forced && trivialOfferChoice(session.game.pending) !== null) {
    session.decision = { kind: "auto_offer", entry: null };
  }
};

const applyDecisionMove = (session: SessionHost, decision: DecisionRecord): void => {
  if (decision.kind === "action") {
    session.game.applyAction(1, decision.action);
  } else if (decision.kind === "auto_offer") {
    session.game.applyChoice(HUMAN, 0);
  } else {
    session.game.applyChoice(1, decision.choice ?? 0);
  }
};

const recordDecisionError = (session: SessionHost, entry: DecisionEntry, error: unknown): void => {
  const message = error instanceof Error ? error.message : String(error);
  if (entry === null) {
    throw new Error(message, { cause: error });
  }
  entry.error = message;
  session.fail(`bot illegal move: ${message}`);
};

type DecisionEntry = BotLogEntry | null;

export const applyDecision = (session: SessionHost): void => {
  const decision: DecisionRecord | null = session.decision;
  session.decision = null;
  if (decision === null) {
    return;
  }
  try {
    applyDecisionMove(session, decision);
  } catch (error) {
    recordDecisionError(session, decision.entry ?? null, error);
    return;
  }
  settleSession(session);
};
