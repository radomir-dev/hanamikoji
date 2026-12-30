import { ClientBot } from "@/bots/client-bot.ts";
import { botMeta } from "@/bots/registry.ts";
import type { Offer, PlayerView } from "@/engine/types.ts";
import { isRecord } from "@/engine/validation.ts";

import { CommandError } from "./debug-command-error.ts";
import { isBotReply } from "./debug-session-types.ts";
import type { BotLogEntry, BotReply, SlimLogRecord, SessionHost } from "./debug-session-types.ts";

const errorText = (error: unknown): string => (error instanceof Error ? error.message : String(error));

const timeoutMs = (session: SessionHost, explicit: number | null): number => {
  if (explicit !== null) {
    return explicit;
  }
  const meta = botMeta(session.botName);
  return Math.max(meta?.timeoutMs ?? session.timeout * 1000, session.timeout * 1000);
};

export const launchBot = async (session: SessionHost): Promise<number> => {
  const client = await ClientBot.create(session.botName, { timeoutMs: timeoutMs(session, null) });
  session.client = client;
  session.botVersion = client.version;
  return timeoutMs(session, null);
};

const createEntry = (
  session: SessionHost,
  kind: BotLogEntry["kind"],
  state: PlayerView,
  offer: Offer | null
): BotLogEntry => {
  const entry: BotLogEntry = {
    id: session.nextLogId,
    kind,
    state,
    offer,
    reply: null,
    result: null,
    latency_ms: null,
    error: null,
  };
  session.nextLogId += 1;
  session.log.push(entry);
  return entry;
};

const nextReplayRecord = (session: SessionHost, kind: BotLogEntry["kind"]): Record<string, unknown> => {
  if (session.replayLog === null || session.replayLog.length === 0) {
    throw new CommandError("session state has missing bot entry");
  }
  const recorded = session.replayLog.shift();
  if (!isRecord(recorded) || recorded.kind !== kind) {
    throw new CommandError("session state has unexpected bot entry");
  }
  return recorded;
};

const startReplayEntry = (
  session: SessionHost,
  kind: BotLogEntry["kind"],
  state: PlayerView,
  offer: Offer | null
): BotLogEntry => {
  const recorded = nextReplayRecord(session, kind);
  const entry = createEntry(session, kind, state, offer);
  entry.reply = isBotReply(recorded.reply) ? recorded.reply : null;
  entry.result = structuredClone(recorded.result ?? null);
  entry.latency_ms = typeof recorded.latency_ms === "number" ? recorded.latency_ms : null;
  entry.error = typeof recorded.error === "string" ? recorded.error : null;
  if (entry.reply === null) {
    session.fail(`bot ${kind}: ${entry.error ?? "bot reply missing"}`);
  }
  return entry;
};

const callClient = async (
  client: ClientBot,
  kind: BotLogEntry["kind"],
  state: PlayerView,
  offer: Offer | null
): Promise<BotReply> => {
  if (kind === "choose_action") {
    return { type: "action", action: await client.chooseAction(state) };
  }
  if (offer === null) {
    throw new CommandError("offer is missing");
  }
  return { type: "choice", choice: await client.respondOffer(state, offer) };
};

const recordOutcome = (entry: BotLogEntry, reply: BotReply | null, elapsed: number, failure: string | null): void => {
  entry.latency_ms = Math.round(elapsed * 100) / 10;
  if (reply === null) {
    entry.error = failure;
    return;
  }
  entry.reply = reply;
  entry.result = reply.type === "action" ? reply.action : reply.choice;
};

const ensureClient = async (session: SessionHost): Promise<ClientBot> => {
  if (session.client === null && session.error === null) {
    await launchBot(session);
  }
  if (session.client === null) {
    throw new CommandError("bot process is not running");
  }
  return session.client;
};

interface LiveAsk {
  session: SessionHost;
  entry: BotLogEntry;
  kind: BotLogEntry["kind"];
  state: PlayerView;
  offer: Offer | null;
}

const liveBotAsk = async ({ session, entry, kind, state, offer }: LiveAsk): Promise<BotReply | null> => {
  const started = performance.now();
  try {
    const client = await ensureClient(session);
    const reply = await callClient(client, kind, state, offer);
    recordOutcome(entry, reply, performance.now() - started, null);
    return reply;
  } catch (error) {
    const message = errorText(error);
    recordOutcome(entry, null, performance.now() - started, message);
    session.fail(`bot ${kind}: ${message}`);
    return null;
  }
};

export const askBot = async (
  session: SessionHost,
  kind: BotLogEntry["kind"],
  state: PlayerView,
  offer: Offer | null = null
): Promise<[BotLogEntry, BotReply | null]> => {
  if (session.replayLog !== null) {
    const entry = startReplayEntry(session, kind, state, offer);
    return [entry, entry.reply];
  }
  const entry = createEntry(session, kind, state, offer);
  const reply = await liveBotAsk({ session, entry, kind, state, offer });
  return [entry, reply];
};

export const replayRecord = (value: unknown): SlimLogRecord | null =>
  isRecord(value) && typeof value.kind === "string" && "reply" in value && "result" in value
    ? { kind: value.kind, reply: value.reply, latency_ms: value.latency_ms, error: value.error, result: value.result }
    : null;
