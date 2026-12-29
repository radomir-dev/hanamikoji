import type { Seat } from "../engine/types.ts";
import type { BotSpec, MatchResult } from "./match.ts";
import { playMatch } from "./match.ts";

export interface SeriesOptions {
  games: number;
  seed: number;
  timeoutMs: number;
  maxRounds?: number;
  jobs?: number;
}

export interface ScheduledGame {
  index: number;
  seed: number;
  tsSeat: Seat;
}

export interface SeriesSummary {
  games: number;
  wins: number;
  draws: number;
  losses: number;
  tsForfeits: number;
  opponentForfeits: number;
  scoreRate: number;
  standardError: number;
  margin: number;
  withinNoise: boolean;
  passed: boolean;
}

export interface SeriesOutcome {
  tsSeat: Seat;
  result: MatchResult;
}

interface Tally {
  wins: number;
  draws: number;
  losses: number;
  tsForfeits: number;
  opponentForfeits: number;
}

const SEAT_MARGIN = 1.96;

export const seriesSchedule = (games: number, seed: number): ScheduledGame[] => {
  if (!Number.isInteger(games) || games < 1) {
    throw new Error("games must be a positive integer");
  }
  if (!Number.isInteger(seed)) {
    throw new TypeError("seed must be an integer");
  }
  return Array.from({ length: games }, (_, index) => ({
    index,
    seed: seed + index,
    tsSeat: index % 2 === 0 ? 0 : 1,
  }));
};

const playOne = async (
  game: ScheduledGame,
  tsSpec: BotSpec,
  opponent: BotSpec,
  options: SeriesOptions
): Promise<SeriesOutcome> => {
  const specs: [BotSpec, BotSpec] = game.tsSeat === 0 ? [tsSpec, opponent] : [opponent, tsSpec];
  const result = await playMatch(specs, {
    seed: game.seed,
    timeoutMs: options.timeoutMs,
    maxRounds: options.maxRounds,
  });
  return { tsSeat: game.tsSeat, result };
};

const playScheduled = async (
  schedule: readonly ScheduledGame[],
  tsSpec: BotSpec,
  opponent: BotSpec,
  options: SeriesOptions
): Promise<SeriesOutcome[]> => {
  const outcomes: (SeriesOutcome | undefined)[] = [];
  let cursor = 0;
  const worker = async (): Promise<void> => {
    const game = schedule[cursor];
    cursor += 1;
    if (game === undefined) {
      return;
    }
    outcomes[game.index] = await playOne(game, tsSpec, opponent, options);
    await worker();
  };
  const jobs = options.jobs ?? 1;
  if (!Number.isInteger(jobs) || jobs < 1) {
    throw new Error("jobs must be a positive integer");
  }
  const count = Math.min(jobs, schedule.length);
  const workers = Array.from({ length: count }, async () => {
    await worker();
  });
  await Promise.all(workers);
  return outcomes.filter((outcome): outcome is SeriesOutcome => outcome !== undefined);
};

const recordOutcome = (tally: Tally, outcome: SeriesOutcome): void => {
  const { tsSeat, result } = outcome;
  if (result.winnerSeat === -1) {
    tally.draws += 1;
  } else if (result.winnerSeat === tsSeat) {
    tally.wins += 1;
  } else {
    tally.losses += 1;
  }
  if (result.reason === "forfeit") {
    if (result.winnerSeat === tsSeat) {
      tally.opponentForfeits += 1;
    } else {
      tally.tsForfeits += 1;
    }
  }
};

export const summariseSeries = (outcomes: readonly SeriesOutcome[]): SeriesSummary => {
  const tally: Tally = { wins: 0, draws: 0, losses: 0, tsForfeits: 0, opponentForfeits: 0 };
  for (const outcome of outcomes) {
    recordOutcome(tally, outcome);
  }
  const games = outcomes.length;
  const scoreRate = games === 0 ? 0 : (tally.wins + 0.5 * tally.draws) / games;
  const standardError = games === 0 ? 0 : 0.5 / Math.sqrt(games);
  const margin = SEAT_MARGIN * standardError;
  const withinNoise = games > 0 && Math.abs(scoreRate - 0.5) <= margin;
  const forfeits = tally.tsForfeits + tally.opponentForfeits;
  return {
    games,
    ...tally,
    scoreRate,
    standardError,
    margin,
    withinNoise,
    passed: withinNoise && forfeits === 0,
  };
};

export const runSeries = async (tsSpec: BotSpec, opponent: BotSpec, options: SeriesOptions): Promise<SeriesSummary> => {
  const schedule = seriesSchedule(options.games, options.seed);
  const outcomes = await playScheduled(schedule, tsSpec, opponent, options);
  return summariseSeries(outcomes);
};
