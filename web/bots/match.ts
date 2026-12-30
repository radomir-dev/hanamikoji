import { Game, MAX_ROUNDS_DEFAULT } from "../engine/rules.ts";
import type { Offer, Seat, Waiting } from "../engine/types.ts";
import { IllegalMoveError } from "../engine/validation.ts";
import { BotConnection } from "./bot-connection.ts";
import { BotError } from "./errors.ts";
import type { BotTransport, GameOverReason } from "./types.ts";

export interface BotSpec {
  name: string;
  timeoutMs?: number;
  open: () => BotTransport;
}

export interface MatchOptions {
  seed: number | bigint;
  timeoutMs: number;
  maxRounds?: number;
}

export type MatchMove = { seat: number; action: unknown } | { seat: number; choice: unknown };

export interface MatchResult {
  seed: number | bigint;
  bots: [string, string];
  winnerSeat: number;
  winner: string;
  reason: GameOverReason;
  detail: string;
  rounds: number;
  score: [number, number];
  geishas: [number, number];
  moves: MatchMove[];
}

interface Outcome {
  winnerSeat: number;
  reason: GameOverReason;
  detail: string;
}

type Connections = [BotConnection | null, BotConnection | null];

const failFor = (seat: Seat, detail: string): Outcome => ({
  winnerSeat: seat === 0 ? 1 : 0,
  reason: "forfeit",
  detail: `seat ${seat}: ${detail}`,
});

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

const offerFor = (game: Game): Offer => {
  const { pending } = game;
  if (!pending) {
    throw new Error("choice requested without pending offer");
  }
  if (pending.kind === "gift") {
    return { kind: "gift", cards: [...pending.cards] };
  }
  return { kind: "competition", groups: [[...pending.groups[0]], [...pending.groups[1]]] };
};

const forfeitOutcome = (seat: Seat, kind: Waiting["kind"], error: unknown): Outcome => {
  if (error instanceof IllegalMoveError) {
    return failFor(seat, `illegal ${kind}: ${error.message}`);
  }
  if (error instanceof BotError) {
    return failFor(seat, `${kind}: ${error.message}`);
  }
  throw error;
};

const startBot = async (
  spec: BotSpec,
  options: MatchOptions,
  connections: Connections,
  seat: Seat
): Promise<Outcome | null> => {
  try {
    const connection = new BotConnection(spec.open(), {
      timeoutMs: spec.timeoutMs ?? options.timeoutMs,
      name: spec.name,
    });
    connections[seat] = connection;
    await connection.start();
    return null;
  } catch (error) {
    return failFor(seat, `handshake: ${messageOf(error)}`);
  }
};

const playTurn = async (
  game: Game,
  waiting: Waiting,
  connection: BotConnection,
  moves: MatchMove[]
): Promise<Outcome | null> => {
  const { seat, kind } = waiting;
  const state = game.view(seat);
  try {
    if (kind === "action") {
      const action = await connection.chooseAction(state);
      moves.push({ seat, action });
      game.applyAction(seat, action);
      return null;
    }
    const choice = await connection.respondOffer(state, offerFor(game));
    moves.push({ seat, choice });
    game.applyChoice(seat, choice);
    return null;
  } catch (error) {
    return forfeitOutcome(seat, kind, error);
  }
};

const playNext = async (game: Game, connections: Connections, moves: MatchMove[]): Promise<Outcome> => {
  if (game.winner !== null) {
    return { winnerSeat: game.winner, reason: "normal", detail: "" };
  }
  const { waiting } = game;
  if (!waiting) {
    throw new Error("game has no waiting seat");
  }
  const connection = connections[waiting.seat];
  if (!connection) {
    return failFor(waiting.seat, "bot not running");
  }
  const failure = await playTurn(game, waiting, connection, moves);
  if (failure) {
    return failure;
  }
  return await playNext(game, connections, moves);
};

const winnerName = (winnerSeat: number, bots: [string, string]): string => {
  if (winnerSeat === 0) {
    return bots[0];
  }
  if (winnerSeat === 1) {
    return bots[1];
  }
  return "draw";
};

const buildResult = (
  game: Game,
  botSpecs: readonly [BotSpec, BotSpec],
  moves: MatchMove[],
  outcome: Outcome
): MatchResult => {
  const bots: [string, string] = [botSpecs[0].name, botSpecs[1].name];
  return {
    seed: game.seed,
    bots,
    winnerSeat: outcome.winnerSeat,
    winner: winnerName(outcome.winnerSeat, bots),
    reason: outcome.reason,
    detail: outcome.detail,
    rounds: game.round + 1,
    score: [game.score(0), game.score(1)],
    geishas: [game.geishaCount(0), game.geishaCount(1)],
    moves,
  };
};

const finishConnections = (connections: Connections, result: MatchResult): void => {
  for (const connection of connections) {
    if (connection) {
      connection.finish({
        winner_seat: result.winnerSeat,
        reason: result.reason,
        score: result.score,
      });
    }
  }
};

export const playMatch = async (botSpecs: readonly [BotSpec, BotSpec], options: MatchOptions): Promise<MatchResult> => {
  const game = new Game(options.seed, options.maxRounds ?? MAX_ROUNDS_DEFAULT);
  const moves: MatchMove[] = [];
  const connections: Connections = [null, null];
  let outcome = await startBot(botSpecs[0], options, connections, 0);
  outcome ??= await startBot(botSpecs[1], options, connections, 1);
  outcome ??= await playNext(game, connections, moves);
  const result = buildResult(game, botSpecs, moves, outcome);
  finishConnections(connections, result);
  return result;
};
