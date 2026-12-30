import { isRecord } from "@/engine/validation.ts";

import { CommandError } from "./debug-command-error.ts";
import { dispatchCommand } from "./debug-session-dispatch.ts";
import type { SessionCommand, SessionFactory, SessionHost } from "./debug-session-types.ts";
import { parseCommands } from "./debug-session-undo.ts";

const replayCommands = async (session: SessionHost, commands: SessionCommand[]): Promise<void> => {
  if (commands.length === 0) {
    return;
  }
  const [first, ...rest] = commands;
  if (first === undefined) {
    return;
  }
  try {
    await dispatchCommand(session, first.name, first.payload);
  } catch (error) {
    throw new CommandError(`cannot restore session: ${error instanceof Error ? error.message : String(error)}`);
  }
  await replayCommands(session, rest);
};

const slimLog = (session: SessionHost) =>
  session.log.map((entry) => ({
    kind: entry.kind,
    reply: structuredClone(entry.reply),
    latency_ms: entry.latency_ms,
    error: entry.error,
    result: structuredClone(entry.result),
  }));

const readRestoreFields = (rawState: unknown, botName: string) => {
  if (!isRecord(rawState) || rawState.v !== 1) {
    throw new CommandError("unsupported session state");
  }
  if (rawState.bot !== botName) {
    throw new CommandError("session state bot does not match");
  }
  const commands = parseCommands(rawState.commands);
  if (commands === null || !Array.isArray(rawState.log)) {
    throw new CommandError("invalid session state");
  }
  return { state: rawState, commands, records: rawState.log };
};

const createRestoredSession = (
  botName: string,
  timeout: number,
  state: Record<string, unknown>,
  factory: SessionFactory
): SessionHost => {
  const first = typeof state.first === "number" ? state.first : 0;
  try {
    return factory(botName, timeout, state.hand, first);
  } catch (error) {
    throw new CommandError(`cannot restore session: ${error instanceof Error ? error.message : String(error)}`);
  }
};

const applyRestoredMeta = (session: SessionHost, state: Record<string, unknown>): void => {
  session.replayLog = null;
  session.notice = typeof state.notice === "string" ? state.notice : null;
  session.error = typeof state.error === "string" ? state.error : null;
  session.botVersion = typeof state.bot_version === "string" ? state.bot_version : "";
};

export const restoreDebugSession = async (
  botName: string,
  timeout: number,
  rawState: unknown,
  factory: SessionFactory
): Promise<SessionHost> => {
  const { state, commands, records } = readRestoreFields(rawState, botName);
  const session = createRestoredSession(botName, timeout, state, factory);
  session.replayLog = structuredClone(records);
  await replayCommands(session, commands);
  if (session.replayLog !== null && session.replayLog.length > 0) {
    throw new CommandError("session state has unused bot entries");
  }
  if (JSON.stringify(slimLog(session)) !== JSON.stringify(records)) {
    throw new CommandError("session state does not replay identically");
  }
  applyRestoredMeta(session, state);
  return session;
};
