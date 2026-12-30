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

const settleReply = (
  reply: WorkerReply,
  expected: "action" | "choice",
  deferred: PromiseWithResolvers<WorkerReply>
): void => {
  if (reply.type === "error") {
    deferred.reject(new BotError(reply.message));
  } else if (reply.type === expected) {
    deferred.resolve(reply);
  } else {
    deferred.reject(new BotError(`unexpected bot reply: ${reply.type}`));
  }
};

export class ReplyHandler {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly deferred = Promise.withResolvers<WorkerReply>();
  private readonly waiter: ReplyWaiter;

  constructor(waiter: ReplyWaiter) {
    this.waiter = waiter;
  }

  async wait(): Promise<WorkerReply> {
    this.timer = setTimeout(() => {
      this.waiter.worker.terminate();
      this.waiter.markDone?.();
      this.deferred.reject(
        new BotError(`${this.waiter.name} timed out after ${(this.waiter.timeoutMs / 1000).toFixed(2)}s`)
      );
    }, this.waiter.timeoutMs);
    this.waiter.worker.addEventListener("message", this.handleMessage);
    return await this.deferred.promise;
  }

  private readonly handleMessage = (event: MessageEvent<unknown>): void => {
    const reply = event.data;
    if (!isWorkerReply(reply) || !("id" in reply) || reply.id !== this.waiter.id) {
      return;
    }
    if (this.timer !== null) {
      clearTimeout(this.timer);
    }
    this.waiter.worker.removeEventListener("message", this.handleMessage);
    this.waiter.markDone?.();
    settleReply(reply, this.waiter.expected, this.deferred);
  };
}
