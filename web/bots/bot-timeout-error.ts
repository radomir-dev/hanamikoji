import { BotError } from "./errors.ts";

export class BotTimeoutError extends BotError {
  constructor(message: string) {
    super(message);
    this.name = "BotTimeoutError";
  }
}
