import { isWorkerReply } from "./bot-client-protocol.ts";
import type { WorkerReply } from "./bot-client-protocol.ts";
import { BotError } from "./errors.ts";

export interface ReplyWaiter {
  worker: Worker;
  id: number;
  expected: "action" | "choice";
  timeoutMs: number;
  name: string;
  markDone: (() => void) | null;
}

export class ReplyHandler {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly deferred = Promise.withResolvers<WorkerReply>();
  private readonly waiter: ReplyWaiter;
  private done = false;

  constructor(waiter: ReplyWaiter) {
    this.waiter = waiter;
  }

  async wait(): Promise<WorkerReply> {
    this.timer = setTimeout(() => {
      const message = `${this.waiter.name} timed out after ${(this.waiter.timeoutMs / 1000).toFixed(2)}s`;
      this.waiter.worker.terminate();
      this.waiter.markDone?.();
      this.finish(new BotError(message));
    }, this.waiter.timeoutMs);
    this.waiter.worker.addEventListener("message", this.handleMessage);
    return await this.deferred.promise;
  }

  cancel(message: string): void {
    this.finish(new BotError(message));
  }

  private finish(error?: BotError, reply?: WorkerReply): void {
    if (this.done) {
      return;
    }
    this.done = true;
    if (this.timer !== null) {
      clearTimeout(this.timer);
    }
    this.waiter.worker.removeEventListener("message", this.handleMessage);
    if (error !== undefined) {
      this.deferred.reject(error);
      return;
    }
    if (reply !== undefined) {
      this.deferred.resolve(reply);
    }
  }

  private readonly handleMessage = (event: MessageEvent<unknown>): void => {
    const reply = event.data;
    if (!isWorkerReply(reply) || !("id" in reply) || reply.id !== this.waiter.id) {
      return;
    }
    this.waiter.markDone?.();
    if (reply.type === "error") {
      this.finish(new BotError(reply.message));
      return;
    }
    if (reply.type !== this.waiter.expected) {
      this.finish(new BotError(`unexpected bot reply: ${reply.type}`));
      return;
    }
    this.finish(undefined, reply);
  };
}
