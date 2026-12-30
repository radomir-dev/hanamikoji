import { ClientBot } from "@/bots/client-bot.ts";
import { botMeta } from "@/bots/registry.ts";
import type { Seat } from "@/engine/types.ts";

import { logFileName } from "./log-file-name.ts";
import { BOT, HUMAN, PlayGame } from "./play-engine.ts";
import { PlayError } from "./play-error.ts";
import { advance, botStep, finishIfOver } from "./play-session-bots.ts";
import { SessionClosedError } from "./play-session-closed-error.ts";
import { buildPlaySnapshot, playPhase } from "./play-session-snapshot.ts";
import type { RawPlayLog, DecisionRecord } from "./session-log.ts";
import type { PlayBot, PlayMode, PlayPhase, PlaySnapshot } from "./types.ts";

interface Setup {
  botName: string;
  opponentName: string | null;
  seed: number;
  firstUi: number;
}

const errorText = (error: unknown): string => (error instanceof Error ? error.message : String(error));

const makeBotInfo = (name: string, version: string): PlayBot => {
  const meta = botMeta(name);
  return { name, version, language: meta?.language ?? "", source: meta?.source ?? "" };
};

export class LocalPlaySession {
  readonly mode: PlayMode;
  readonly seed: number;
  readonly matchFirstPlayer: Seat;
  readonly game: PlayGame;
  botClient: ClientBot | null;
  opponentClient: ClientBot | null;
  readonly botVersion: string;
  readonly opponentVersion: string;
  readonly botName: string;
  readonly opponentName: string | null;
  error: string | null = null;
  readonly decisions: DecisionRecord[] = [];
  rawLog: RawPlayLog | null = null;
  logId: string | null = null;
  downloadUrl: string | null = null;
  reviewUrl: string | null = null;
  closed = false;

  constructor(mode: PlayMode, setup: Setup, botClient: ClientBot, opponentClient: ClientBot | null) {
    this.mode = mode;
    this.botName = setup.botName;
    this.opponentName = setup.opponentName;
    this.seed = setup.seed;
    this.botClient = botClient;
    this.opponentClient = opponentClient;
    this.botVersion = botClient.version;
    this.opponentVersion = opponentClient?.version ?? "";
    this.matchFirstPlayer = setup.firstUi === 0 ? HUMAN : BOT;
    this.game = new PlayGame(setup.seed, 100, this.matchFirstPlayer);
  }

  botFor(seat: Seat): ClientBot | null {
    return seat === HUMAN && this.mode === "bots" ? this.opponentClient : this.botClient;
  }

  info(seat: Seat): PlayBot {
    if (seat === HUMAN && this.mode === "bots" && this.opponentName !== null) {
      return makeBotInfo(this.opponentName, this.opponentVersion);
    }
    return makeBotInfo(this.botName, this.botVersion);
  }

  fail(message: string): void {
    this.error = message;
    this.closeClients();
  }

  closeClients(): void {
    this.botClient?.close();
    this.opponentClient?.close();
    this.botClient = null;
    this.opponentClient = null;
  }

  phase(): PlayPhase {
    return playPhase(this.game, this.mode, this.error);
  }

  snapshot(): PlaySnapshot {
    return buildPlaySnapshot({
      mode: this.mode,
      seed: this.seed,
      matchFirstPlayer: this.matchFirstPlayer,
      game: this.game,
      error: this.error,
      botInfo: (seat) => this.info(seat === 0 ? BOT : HUMAN),
      phase: () => this.phase(),
      logInfo: () =>
        this.logId === null || this.downloadUrl === null || this.rawLog === null
          ? null
          : {
              id: this.logId,
              human_won: this.game.winner === HUMAN,
              download_url: this.downloadUrl,
              file_name: logFileName(this.rawLog),
              review_url: this.reviewUrl ?? "/reviewer?upload=1",
            },
    });
  }

  private async runSubmit(apply: () => void): Promise<PlaySnapshot> {
    try {
      apply();
    } catch (error) {
      throw new PlayError(errorText(error));
    }
    await advance(this);
    if (this.closed) {
      throw new SessionClosedError();
    }
    return this.snapshot();
  }

  async submitAction(action: unknown): Promise<PlaySnapshot> {
    if (this.phase() !== "human_action") {
      throw new PlayError("it is not the human's action right now");
    }
    return await this.runSubmit(() => {
      this.game.applyAction(HUMAN, action);
    });
  }

  async submitChoice(choice: unknown): Promise<PlaySnapshot> {
    if (this.phase() !== "human_choice") {
      throw new PlayError("there is no bot offer to answer");
    }
    return await this.runSubmit(() => {
      this.game.applyChoice(HUMAN, choice);
    });
  }

  async step(): Promise<PlaySnapshot> {
    if (this.mode !== "bots") {
      throw new PlayError("single-step advance requires a bots game");
    }
    if (this.phase() !== "bot_turn") {
      throw new PlayError("no bot move pending");
    }
    await botStep(this, this.game.waiting.seat);
    await finishIfOver(this);
    if (this.closed) {
      throw new SessionClosedError();
    }
    return this.snapshot();
  }

  async nextRound(): Promise<PlaySnapshot> {
    if (this.phase() !== "round_end") {
      throw new PlayError("the round is not finished");
    }
    return await this.runSubmit(() => {
      this.game.nextRound();
    });
  }

  close(): void {
    this.closed = true;
    this.closeClients();
  }
}

const openOpponent = async (name: string | null): Promise<ClientBot | null> => {
  if (name === null) {
    return null;
  }
  const meta = botMeta(name);
  if (meta === undefined) {
    throw new PlayError(`unknown bot: ${name}`);
  }
  return await ClientBot.create(name, { timeoutMs: meta.timeoutMs ?? 10_000 });
};

const openClients = async (botName: string, opponentName: string | null): Promise<[ClientBot, ClientBot | null]> => {
  const meta = botMeta(botName);
  if (meta === undefined) {
    throw new PlayError(`unknown bot: ${botName}`);
  }
  const botClient = await ClientBot.create(botName, { timeoutMs: meta.timeoutMs ?? 10_000 });
  try {
    return [botClient, await openOpponent(opponentName)];
  } catch (error) {
    botClient.close();
    throw error;
  }
};

export const startBots = async (
  botName: string,
  opponentName: string | null,
  firstUi: number,
  seed?: number
): Promise<LocalPlaySession> => {
  const [botClient, opponentClient] = await openClients(botName, opponentName);
  const setup: Setup = {
    botName,
    opponentName,
    seed: seed ?? Math.floor(Math.random() * 2_147_483_648),
    firstUi,
  };
  const session = new LocalPlaySession(opponentName === null ? "human" : "bots", setup, botClient, opponentClient);
  await advance(session);
  return session;
};

export const startPlaySession = async (
  bot: string,
  opponent: string | null,
  first: number
): Promise<LocalPlaySession> => await startBots(bot, opponent, first);
