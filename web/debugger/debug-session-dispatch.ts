import { CommandError } from "./debug-command-error.ts";
import {
  calculateBotCommand,
  chooseDrawCommand,
  confirmBotCommand,
  submitActionCommand,
  submitBotHandCommand,
  submitChoiceCommand,
  submitRevealCommand,
} from "./debug-session-moves.ts";
import type { SessionHost } from "./debug-session-types.ts";
import { undoSession } from "./debug-session-undo.ts";

type Handler = (session: SessionHost, payload: unknown) => Promise<void> | void;

const HANDLERS: Record<string, Handler> = {
  hand: (session, payload) => {
    submitBotHandCommand(session, payload);
  },
  draw: (session, payload) => {
    chooseDrawCommand(session, payload);
  },
  calculate: async (session) => {
    await calculateBotCommand(session);
  },
  confirm: (session) => {
    confirmBotCommand(session);
  },
  action: async (session, payload) => {
    await submitActionCommand(session, payload);
  },
  choice: (session, payload) => {
    submitChoiceCommand(session, payload);
  },
  reveal: (session, payload) => {
    submitRevealCommand(session, payload);
  },
  undo: async (session) => {
    await undoSession(session, dispatchCommand);
  },
};

export const dispatchCommand = async (session: SessionHost, name: string, payload: unknown): Promise<void> => {
  const handler = HANDLERS[name];
  if (handler === undefined) {
    throw new CommandError(`unknown command: ${name}`);
  }
  await handler(session, payload);
};
