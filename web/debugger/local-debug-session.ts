import type { ClientBot } from "@/bots/client-bot.ts";
import type { Seat } from "@/engine/types.ts";

import { CommandError } from "./debug-command-error.ts";
import { DebugGame, validateBotHand } from "./debug-game.ts";
import { sessionPhase } from "./debug-phase.ts";
import { dispatchCommand } from "./debug-session-dispatch.ts";
import { restoreDebugSession } from "./debug-session-restore.ts";
import type { BotLogEntry, DecisionRecord, SessionCommand, SessionHost } from "./debug-session-types.ts";
import { isActionPayload } from "./debug-session-types.ts";
import { buildSnapshot } from "./debug-snapshot.ts";
import { encodeToken } from "@/lib/state-codec.ts";
import type { ActionPayload, BotDecision, LogEntry, SessionBot, SessionSnapshot } from "./types.ts";

export class LocalDebugSession implements SessionHost {
  readonly botName: string;
  readonly timeout: number;
  readonly initialHand: number[];
  readonly firstPlayer: Seat;
  botVersion = "";
  client: ClientBot | null = null;
  error: string | null = null;
  log: BotLogEntry[] = [];
  nextLogId = 1;
  commands: SessionCommand[] = [];
  notice: string | null = null;
  decision: DecisionRecord | null = null;
  replayLog: unknown[] | null = null;
  readonly game: DebugGame;

  constructor(botName: string, timeout: number, hand: unknown, firstPlayer: number) {
    if (firstPlayer !== 0 && firstPlayer !== 1) {
      throw new CommandError("first player must be 0 (human) or 1 (bot)");
    }
    let formatted: number[];
    try {
      formatted = validateBotHand(hand);
    } catch (error) {
      throw new CommandError(error instanceof Error ? error.message : String(error));
    }
    this.botName = botName;
    this.timeout = timeout;
    this.initialHand = [...formatted];
    this.firstPlayer = firstPlayer;
    this.game = new DebugGame(firstPlayer);
    this.game.setupRound(formatted);
  }

  static async restore(botName: string, timeout: number, rawState: unknown): Promise<LocalDebugSession> {
    const session = await restoreDebugSession(
      botName,
      timeout,
      rawState,
      (name, seconds, hand, first) => new LocalDebugSession(name, seconds, hand, first)
    );
    if (!(session instanceof LocalDebugSession)) {
      throw new CommandError("restored session has the wrong type");
    }
    return session;
  }

  fresh(): LocalDebugSession {
    return new LocalDebugSession(this.botName, this.timeout, this.initialHand, this.firstPlayer);
  }

  get phase(): SessionSnapshot["phase"] {
    return sessionPhase(this.error, this.game.winner, this.decision !== null, this.game.waiting);
  }

  botInfo(): SessionBot {
    return { name: this.botName, version: this.botVersion };
  }

  fail(message: string): void {
    this.error = message;
    this.client?.close();
    this.client = null;
  }

  closeClient(): void {
    this.client?.close();
    this.client = null;
  }

  close(): void {
    this.closeClient();
  }

  finishGame(): void {
    this.client?.close();
    this.client = null;
  }

  record(name: string, payload: unknown): void {
    this.commands.push({ name, payload: structuredClone(payload) });
    this.notice = null;
  }

  stateDict(): Record<string, unknown> {
    return {
      v: 1,
      bot: this.botName,
      hand: [...this.initialHand],
      first: this.firstPlayer,
      bot_version: this.botVersion,
      commands: this.commands.map((command) => ({ name: command.name, payload: structuredClone(command.payload) })),
      log: this.log.map((entry) => ({
        kind: entry.kind,
        reply: structuredClone(entry.reply),
        latency_ms: entry.latency_ms,
        error: entry.error,
        result: structuredClone(entry.result),
      })),
      notice: this.notice,
      error: this.error,
    };
  }

  snapshotLog(): LogEntry[] {
    return this.log.map((entry): LogEntry => {
      const base = { offer: entry.offer, latency_ms: entry.latency_ms, error: entry.error };
      if (entry.kind === "choose_action") {
        const result: ActionPayload | null = isActionPayload(entry.result) ? entry.result : null;
        return { kind: "choose_action", result, ...base };
      }
      const result = typeof entry.result === "number" ? entry.result : null;
      return { kind: "respond_offer", result, ...base };
    });
  }

  decisionPayload(): BotDecision | null {
    if (this.decision === null) {
      return null;
    }
    if (this.decision.kind === "action") {
      return { kind: "action", action: structuredClone(this.decision.action ?? {}) };
    }
    if (this.decision.kind === "auto_offer") {
      return { kind: "auto_offer" };
    }
    return { kind: "choice", choice: this.decision.choice ?? 0, forced: this.decision.forced ?? false };
  }

  async snapshot(): Promise<SessionSnapshot> {
    const state = await encodeToken(this.stateDict());
    return buildSnapshot(this.game, {
      bot: this.botInfo(),
      phase: this.phase,
      log: this.snapshotLog(),
      error: this.error,
      timeout: this.timeout,
      notice: this.notice,
      canUndo: this.commands.length > 0,
      state,
      botDecision: this.decisionPayload(),
    });
  }

  async command(name: string, payload: unknown): Promise<SessionSnapshot> {
    await dispatchCommand(this, name, payload);
    return await this.snapshot();
  }
}
