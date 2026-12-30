import { BOT, HUMAN } from "./play-engine.ts";
import type { PlayGame } from "./play-engine.ts";
import type { PlayBot } from "./types.ts";

export interface RawPlayLog {
  format: "hanamikoji-play";
  version: 1;
  mode: "bots" | "human";
  played_at: string;
  seed: number;
  max_rounds: number;
  bot: PlayBot;
  opponent: PlayBot | null;
  winner: "human" | "bot" | "draw";
  human_won: boolean;
  reason: "normal" | "error";
  error: string | null;
  score: { human: number; bot: number };
  geishas: { human: number; bot: number };
  game_data: {
    players: { id: string; name: string }[];
    rounds: { number: number; move_id: number; time: number; deal: unknown; events: unknown }[];
  };
  bot_decisions: unknown[];
}

export interface DecisionRecord {
  kind: string;
  round: number;
  offer: unknown;
  seat?: number;
  latency_ms?: number;
  reply?: unknown;
  error?: string;
}

export interface RawLogInput {
  game: PlayGame;
  bot: PlayBot;
  decisions: DecisionRecord[];
  error: string | null;
  opponent: PlayBot | null;
}

const winnerName = (winner: number | null): "human" | "bot" | "draw" => {
  if (winner === HUMAN) {
    return "human";
  }
  if (winner === BOT) {
    return "bot";
  }
  return "draw";
};

const roundsOf = (game: PlayGame) =>
  game.roundRecords.map((record) => ({
    number: record.number,
    move_id: record.number,
    time: 0,
    deal: record.deal,
    events: record.events,
  }));

const playersOf = (bot: PlayBot, opponent: PlayBot | null) => [
  { id: "bot", name: bot.name || "bot" },
  { id: "human", name: opponent?.name ?? "Ty" },
];

export const buildRawLog = ({ game, bot, decisions, error, opponent }: RawLogInput): RawPlayLog => {
  const winner = winnerName(game.winner);
  return {
    format: "hanamikoji-play",
    version: 1,
    mode: opponent === null ? "human" : "bots",
    played_at: new Date().toISOString().replace(/\.\d{3}Z$/u, "+00:00"),
    seed: game.seed,
    max_rounds: game.maxRounds,
    bot,
    opponent,
    winner,
    human_won: game.winner === HUMAN,
    reason: error === null ? "normal" : "error",
    error,
    score: { human: game.score(HUMAN), bot: game.score(BOT) },
    geishas: { human: game.geishaCount(HUMAN), bot: game.geishaCount(BOT) },
    game_data: { players: playersOf(bot, opponent), rounds: roundsOf(game) },
    bot_decisions: decisions,
  };
};
