import { createInterface } from "node:readline";

import { createBot } from "./catalog.ts";
import { parseRequest } from "./parse-request.ts";
import type { Bot, BotRequest } from "./types.ts";

const send = (value: unknown): void => {
  process.stdout.write(`${JSON.stringify(value)}\n`);
};

const reply = async (bot: Bot, message: BotRequest): Promise<boolean> => {
  if (message.type === "hello") {
    send({ name: bot.name, version: bot.version });
    return true;
  }
  if (message.type === "game_over") {
    return false;
  }
  if (message.type === "choose_action") {
    const action = await bot.chooseAction(message.state);
    send({ type: "action", id: message.id, action });
    return true;
  }
  const choice = await bot.respondOffer(message.state, message.offer);
  send({ type: "choice", id: message.id, choice });
  return true;
};

const main = async (): Promise<void> => {
  const [name] = process.argv.slice(2);
  if (name === undefined) {
    throw new Error("usage: serve-bot.ts <bot-name>");
  }
  const bot = createBot(name);
  const lines = createInterface({ input: process.stdin, crlfDelay: Number.POSITIVE_INFINITY });
  for await (const line of lines) {
    const parsed: unknown = JSON.parse(line);
    const message = parseRequest(parsed);
    if (message === null) {
      throw new Error(`invalid protocol message: ${line.slice(0, 200)}`);
    }
    if (!(await reply(bot, message))) {
      break;
    }
  }
};

await main();
