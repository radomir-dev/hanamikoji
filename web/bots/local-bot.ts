import path from "node:path";
import { pathToFileURL } from "node:url";

import { BotError } from "./errors.ts";
import type { BotSpec } from "./match.ts";
import { isMessageObject } from "./protocol.ts";
import type { Bot, BotRequest, BotTransport } from "./types.ts";

const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));

const answer = async (bot: Bot, message: BotRequest, reply: (value: unknown) => void): Promise<void> => {
  if (message.type === "hello") {
    reply({ name: bot.name, version: bot.version });
    return;
  }
  if (message.type === "choose_action") {
    const action = await bot.chooseAction(message.state);
    reply({ type: "action", id: message.id, action });
    return;
  }
  if (message.type === "respond_offer") {
    const choice = await bot.respondOffer(message.state, message.offer);
    reply({ type: "choice", id: message.id, choice });
  }
};

class LocalBotTransport implements BotTransport {
  private readonly bot: Bot;
  private messageListener: ((message: unknown) => void) | null = null;
  private failureListener: ((message: string) => void) | null = null;
  private closed = false;

  constructor(bot: Bot) {
    this.bot = bot;
  }

  send(message: BotRequest): void {
    if (this.closed) {
      return;
    }
    void this.sendAnswer(message);
  }

  async sendAnswer(message: BotRequest): Promise<void> {
    try {
      await answer(this.bot, message, (value) => {
        this.reply(value);
      });
    } catch (error) {
      this.fail(error);
    }
  }

  onMessage(listener: (message: unknown) => void): void {
    this.messageListener = listener;
  }

  onFailure(listener: (message: string) => void): void {
    this.failureListener = listener;
  }

  close(): void {
    this.closed = true;
  }

  private reply(value: unknown): void {
    if (!this.closed) {
      this.messageListener?.(value);
    }
  }

  private fail(error: unknown): void {
    if (!this.closed) {
      this.failureListener?.(errorMessage(error));
    }
  }
}

export const botTransport = (bot: Bot): BotTransport => new LocalBotTransport(bot);

const isBot = (value: unknown): value is Bot => {
  if (!isMessageObject(value)) {
    return false;
  }
  if (typeof value.name !== "string" || typeof value.version !== "string") {
    return false;
  }
  return typeof value.chooseAction === "function" && typeof value.respondOffer === "function";
};

export const loadBotSpec = async (modulePath: string): Promise<BotSpec> => {
  const url = pathToFileURL(path.resolve(modulePath)).href;
  const imported: unknown = await import(url);
  const candidate = isMessageObject(imported) ? imported.bot : undefined;
  if (!isBot(candidate)) {
    throw new BotError(`bot module ${modulePath} must export a bot object`);
  }
  return { name: candidate.name, open: () => botTransport(candidate) };
};
