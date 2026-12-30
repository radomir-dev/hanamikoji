import { CommandError } from "./debug-command-error.ts";
import { payloadRecord, isSessionCommandName } from "./debug-session-types.ts";
import type { SessionCommand, SessionHost } from "./debug-session-types.ts";

const replayCommands = async (
  session: SessionHost,
  commands: SessionCommand[],
  runner: CommandRunner
): Promise<void> => {
  if (commands.length === 0 || session.error !== null) {
    return;
  }
  const [first, ...rest] = commands;
  if (first === undefined) {
    return;
  }
  try {
    await runner(session, first.name, first.payload);
  } catch {
    // the replayed history stops at the first command the bot no longer accepts
  }
  await replayCommands(session, rest, runner);
};

const undoNotice = (fresh: SessionHost, expected: number, diverged: boolean): string | null => {
  if (fresh.error !== null) {
    return `Cofnięto, ale bot zgłosił błąd podczas odtwarzania: ${fresh.error}`;
  }
  if (fresh.commands.length < expected) {
    return "Cofnięto; bot podjął inną decyzję, więc dalsza część historii nie została odtworzona.";
  }
  if (diverged) {
    return "Cofnięto; bot po restarcie podjął inne decyzje — stan może się różnić od poprzedniego.";
  }
  return null;
};

export type CommandRunner = (session: SessionHost, name: string, payload: unknown) => Promise<void>;

export const undoSession = async (session: SessionHost, runner: CommandRunner): Promise<void> => {
  if (session.commands.length === 0) {
    throw new CommandError("nie ma czego cofnąć");
  }
  const commands = session.commands.slice(0, -1);
  const oldResults = session.log.map((entry) => [entry.kind, entry.result]);
  session.close();
  const fresh = session.fresh();
  await replayCommands(fresh, commands, runner);
  const newResults = fresh.log.map((entry) => [entry.kind, entry.result]);
  const diverged = oldResults.some((value, index) => JSON.stringify(value) !== JSON.stringify(newResults[index]));
  fresh.notice = undoNotice(fresh, commands.length, diverged);
  Object.assign(session, fresh);
};

export const parseCommands = (value: unknown): SessionCommand[] | null => {
  if (!Array.isArray(value)) {
    return null;
  }
  const commands: SessionCommand[] = [];
  for (const item of value) {
    const record = payloadRecord(item);
    if (typeof record.name !== "string" || !isSessionCommandName(record.name)) {
      return null;
    }
    commands.push({ name: record.name, payload: record.payload });
  }
  return commands;
};
