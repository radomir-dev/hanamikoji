export class BotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BotError";
  }
}

export const toBotError = (error: unknown): BotError =>
  error instanceof BotError ? error : new BotError(error instanceof Error ? error.message : String(error));
