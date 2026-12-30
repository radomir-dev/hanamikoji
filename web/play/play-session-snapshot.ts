import type { HistoryEntry } from "../engine/types.ts";
import { BOT, HUMAN } from "./play-engine.ts";
import type { PlayGame } from "./play-engine.ts";
import type {
  PlayBot,
  PlayHistoryEntry,
  PlayMode,
  PlayOffer,
  PlayPhase,
  PlayRoundHistory,
  PlaySnapshot,
} from "./types.ts";

export interface SnapshotSource {
  mode: PlayMode;
  seed: number;
  matchFirstPlayer: number;
  game: PlayGame;
  error: string | null;
  botInfo: (seat: number) => PlayBot;
  phase: () => PlayPhase;
  logInfo: () => PlaySnapshot["log"];
}

const offerOf = (game: PlayGame): PlayOffer | null => {
  const pending = game.pendingOffer;
  if (pending === null) {
    return null;
  }
  if (pending.kind === "gift") {
    return { kind: "gift", cards: [...pending.cards] };
  }
  return { kind: "competition", groups: [pending.groups[0], pending.groups[1]] };
};

type HideSecrets = "all" | "opponent" | "none";

const maskCards = (entry: HistoryEntry, hideSecrets: HideSecrets): (number | null)[] | undefined => {
  const hidden = hideSecrets === "all" || (hideSecrets === "opponent" && entry.seat !== HUMAN);
  const mask = hidden && (entry.action === "secret" || entry.action === "trade_off");
  return entry.cards?.map((card) => (mask ? null : card));
};

const cloneHistoryEntry = (entry: HistoryEntry, hideSecrets: HideSecrets): PlayHistoryEntry => {
  if (entry.action === "competition") {
    const groups = (entry.groups ?? []).map((group) => [...group]);
    return { seat: entry.seat, action: entry.action, groups, choice: entry.choice ?? null };
  }
  const cards = maskCards(entry, hideSecrets);
  if (entry.action === "gift") {
    return { seat: entry.seat, action: entry.action, cards, choice: entry.choice ?? null };
  }
  return { seat: entry.seat, action: entry.action, cards };
};

const historyFor = (mode: PlayMode, history: HistoryEntry[]): PlayHistoryEntry[] =>
  history.map((entry) => cloneHistoryEntry(entry, mode === "bots" ? "all" : "opponent"));

const roundsFor = (mode: PlayMode, game: PlayGame): PlayRoundHistory[] => {
  const allHistory = [...game.historyArchive, game.history];
  const hide: HideSecrets = mode === "bots" ? "all" : "opponent";
  return allHistory.map((entries, index) => ({
    round: index + 1,
    entries: entries.map((entry) => cloneHistoryEntry(entry, hide)),
  }));
};

const uiSeat = (seat: number): 0 | 1 => (seat === HUMAN ? 0 : 1);

const activePlayer = (game: PlayGame): 0 | 1 | null => {
  if (game.winner !== null || game.waiting.kind === "round_end") {
    return null;
  }
  const active = game.activePlayer();
  return active === HUMAN ? 0 : 1;
};

const winnerName = (winner: number | null): "human" | "bot" | "draw" | null => {
  if (winner === null) {
    return null;
  }
  if (winner === HUMAN) {
    return "human";
  }
  return winner === BOT ? "bot" : "draw";
};

const spectatorOf = (mode: PlayMode, game: PlayGame): PlaySnapshot["spectator"] => {
  if (mode !== "bots") {
    return null;
  }
  return {
    hands: [[...game.hands[BOT]].toSorted((a, b) => a - b), [...game.hands[HUMAN]].toSorted((a, b) => a - b)],
    secrets: [...game.secrets],
    discards: [[...game.discards[BOT]].toSorted((a, b) => a - b), [...game.discards[HUMAN]].toSorted((a, b) => a - b)],
    history: structuredClone(game.history),
    match_history: [...game.historyArchive, game.history].map((entries, index) => ({
      round: index + 1,
      entries: entries.map((entry) => cloneHistoryEntry(entry, "none")),
    })),
  };
};

const scoreFields = (game: PlayGame) => ({
  turns_taken: game.turnsTaken,
  marks: [...game.marks],
  score: { human: game.score(HUMAN), bot: game.score(BOT) },
  geishas: { human: game.geishaCount(HUMAN), bot: game.geishaCount(BOT) },
  public: { human: [...game.public[HUMAN]], bot: [...game.public[BOT]] },
});

const handFields = (source: SnapshotSource) => {
  const { game } = source;
  const hidden = source.mode === "bots";
  const phase = source.phase();
  return {
    hand: hidden ? [] : [...game.hands[HUMAN]],
    drawn_card: hidden || game.waiting.kind !== "action" || game.waiting.seat !== HUMAN ? null : game.drawn,
    secret: hidden ? null : game.secrets[HUMAN],
    discards: hidden ? [] : [...game.discards[HUMAN]].toSorted((a, b) => a - b),
    revealed_secrets: phase === "round_end" || phase === "game_over" ? [...game.secrets] : null,
  };
};

const tableFields = (source: SnapshotSource) => {
  const { game } = source;
  const hidden = source.mode === "bots";
  return {
    mode: source.mode,
    phase: source.phase(),
    bot: source.botInfo(BOT),
    opponent: hidden ? source.botInfo(HUMAN) : null,
    seed: source.seed,
    round: game.round + 1,
    first_player: uiSeat(game.firstPlayer),
    match_first_player: uiSeat(source.matchFirstPlayer),
    active_player: activePlayer(game),
    ...scoreFields(game),
    ...handFields(source),
  };
};

export const buildPlaySnapshot = (source: SnapshotSource): PlaySnapshot => {
  const { game } = source;
  const hidden = source.mode === "bots";
  return {
    ...tableFields(source),
    used: { human: [...game.used[HUMAN]].toSorted(), bot: [...game.used[BOT]].toSorted() },
    available_actions: hidden
      ? []
      : (["secret", "trade_off", "gift", "competition"] as const).filter((name) => !game.used[HUMAN].has(name)),
    hand_counts: { human: game.hands[HUMAN].length, bot: game.hands[BOT].length },
    pending: offerOf(game),
    history: historyFor(source.mode, game.history),
    match_history: roundsFor(source.mode, game),
    spectator: spectatorOf(source.mode, game),
    winner: winnerName(game.winner),
    error: source.error,
    log: source.logInfo(),
  };
};

export const playPhase = (game: PlayGame, mode: PlayMode, error: string | null): PlayPhase => {
  if (error !== null) {
    return "error";
  }
  if (game.winner !== null) {
    return "game_over";
  }
  const { waiting } = game;
  if (waiting.kind === "round_end") {
    return "round_end";
  }
  if (mode === "bots") {
    return "bot_turn";
  }
  if (waiting.seat === HUMAN) {
    return waiting.kind === "choice" ? "human_choice" : "human_action";
  }
  return "bot_turn";
};
