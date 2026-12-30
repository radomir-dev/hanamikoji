import { HUMAN } from "./debug-game.ts";
import type { SessionSnapshot } from "./types.ts";

export const sessionPhase = (
  error: string | null,
  winner: number | null,
  hasDecision: boolean,
  waiting: { kind: string; seat: number }
): SessionSnapshot["phase"] => {
  if (error !== null) {
    return "error";
  }
  if (winner !== null) {
    return "game_over";
  }
  if (hasDecision) {
    return "bot_decision";
  }
  if (waiting.kind === "setup") {
    return "setup";
  }
  if (waiting.kind === "reveal") {
    return "reveal_secret";
  }
  if (waiting.kind === "draw") {
    return "bot_draw";
  }
  if (waiting.kind === "choice") {
    return waiting.seat === HUMAN ? "human_choice" : "bot_action";
  }
  return waiting.seat === HUMAN ? "human_action" : "bot_action";
};
