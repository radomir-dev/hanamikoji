import type { BotRequest, BotTransport } from "./types.ts";

export class FakeTransport {
  readonly requests: BotRequest[] = [];
  readonly transport: BotTransport;
  private messageListener: ((message: unknown) => void) | null = null;
  private failureListener: ((message: string) => void) | null = null;
  private closed = false;
  private readonly handler: (message: BotRequest) => unknown;

  constructor(handler: (message: BotRequest) => unknown) {
    this.handler = handler;
    this.transport = {
      send: (message) => {
        this.send(message);
      },
      onMessage: (listener) => {
        this.messageListener = listener;
      },
      onFailure: (listener) => {
        this.failureListener = listener;
      },
      close: () => {
        this.closed = true;
      },
    };
  }

  reply(message: unknown): void {
    this.messageListener?.(message);
  }

  fail(message: string): void {
    this.failureListener?.(message);
  }

  isClosed(): boolean {
    return this.closed;
  }

  private send(message: BotRequest): void {
    this.requests.push(message);
    const reply = this.handler(message);
    if (reply !== undefined) {
      queueMicrotask(() => {
        this.messageListener?.(reply);
      });
    }
  }
}

export const createFakeTransport = (handler: (message: BotRequest) => unknown): FakeTransport =>
  new FakeTransport(handler);
