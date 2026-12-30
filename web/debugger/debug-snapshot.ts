import type { Pending, Seat } from "../engine/types.ts";
import { BOT, HUMAN } from "./debug-game.ts";
import type { DebugGame } from "./debug-game.ts";
import { boxState, handCounts, hiddenStats } from "./hidden-stats.ts";
import type { LogEntry, Offer, SessionBot, SessionSnapshot } from "./types.ts";

export interface SnapshotInput {
  bot: SessionBot;
  phase: SessionSnapshot["phase"];
  log: LogEntry[];
  error: string | null;
  timeout: number;
  notice: string | null;
  canUndo: boolean;
  state: string;
  botDecision: SessionSnapshot["bot_decision"];
}

const side = (active: Seat): "human" | "bot" => (active === HUMAN ? "human" : "bot");

export const offerPayload = (pending: Pending | null): Offer | null => {
  if (pending === null) {
    return null;
  }
  if (pending.kind === "gift") {
    return { kind: "gift", cards: [...pending.cards], active: side(pending.active) };
  }
  return {
    kind: "competition",
    groups: [[...pending.groups[0]], [...pending.groups[1]]],
    active: side(pending.active),
  };
};

const activePlayer = (game: DebugGame): Seat | null => {
  if (game.winner !== null || game.waiting.kind === "setup" || game.waiting.kind === "reveal") {
    return null;
  }
  return game.activePlayer();
};

const handsOf = (game: DebugGame): SessionSnapshot["hands"] => ({
  human: [...game.hands[HUMAN]].toSorted((a, b) => a - b),
  bot: [...game.hands[BOT]].toSorted((a, b) => a - b),
});

const discardsOf = (game: DebugGame): SessionSnapshot["discards"] => ({
  human: [...game.discards[HUMAN]].toSorted((a, b) => a - b),
  bot: [...game.discards[BOT]].toSorted((a, b) => a - b),
});

const usedOf = (game: DebugGame): SessionSnapshot["used"] => ({
  human: [...game.used[HUMAN]].toSorted(),
  bot: [...game.used[BOT]].toSorted(),
});

const available = (game: DebugGame): SessionSnapshot["available_actions"] =>
  (["secret", "trade_off", "gift", "competition"] as const).filter((name) => !game.used[HUMAN].has(name)).toSorted();

const tableFields = (game: DebugGame, input: SnapshotInput) => ({
  bot: input.bot,
  phase: input.phase,
  timeout_s: input.timeout,
  round: game.round + 1,
  first_player: game.firstPlayer,
  match_first_player: game.matchFirstPlayer,
  active_player: activePlayer(game),
  marks: [...game.marks],
  score: [game.score(HUMAN), game.score(BOT)] as [number, number],
  geishas: [game.geishaCount(HUMAN), game.geishaCount(BOT)] as [number, number],
  public: { human: [...game.public[HUMAN]], bot: [...game.public[BOT]] },
  hands: handsOf(game),
  hand_counts: handCounts(game, input.phase),
  secrets: { human: game.secrets[HUMAN], bot: game.secrets[BOT] },
  discards: discardsOf(game),
});

export const buildSnapshot = (game: DebugGame, input: SnapshotInput): SessionSnapshot => ({
  ...tableFields(game, input),
  unknown: { secret: game.secretPending, trade_off: game.unknownTradeOff },
  box: boxState(game, input.phase),
  hidden: hiddenStats(game, input.phase),
  used: usedOf(game),
  available_actions: available(game),
  pending: offerPayload(game.pending),
  history: structuredClone(game.history),
  winner: game.winner,
  log: structuredClone(input.log),
  error: input.error,
  notice: input.notice,
  can_undo: input.canUndo,
  state: input.state,
  bot_decision: input.botDecision,
});
