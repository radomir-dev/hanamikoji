import { isWorkerReply } from "./bot-client-protocol.ts";
import { BotError } from "./errors.ts";

interface ReadyValue {
  name: string;
  version: string;
}

export class ReadyWaiter {
  private readonly worker: Worker;
  private readonly name: string;
  private readonly timeoutMs: number;
  private readonly deferred = Promise.withResolvers<ReadyValue>();
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(worker: Worker, name: string, timeoutMs: number) {
    this.worker = worker;
    this.name = name;
    this.timeoutMs = timeoutMs;
  }

  async wait(budgetScale: number): Promise<ReadyValue> {
    this.worker.addEventListener("message", this.handleMessage);
    this.worker.addEventListener("error", this.handleError);
    this.timer = setTimeout(() => {
      this.fail(`bot ${this.name} did not start in time`);
    }, this.timeoutMs);
    this.worker.postMessage({ type: "init", name: this.name, budgetScale }, []);
    return await this.deferred.promise;
  }

  private readonly handleMessage = (event: MessageEvent<unknown>): void => {
    const reply = event.data;
    if (!isWorkerReply(reply) || reply.type === "error") {
      return;
    }
    this.cleanup();
    if (reply.type === "ready") {
      this.deferred.resolve({ name: reply.name, version: reply.version });
    } else if (reply.type === "init_error") {
      this.fail(reply.message);
    }
  };

  private readonly handleError = (event: ErrorEvent): void => {
    this.fail(event.message);
  };

  private fail(message: string): void {
    this.cleanup();
    this.worker.terminate();
    this.deferred.reject(new BotError(message));
  }

  private cleanup(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
    }
    this.worker.removeEventListener("message", this.handleMessage);
    this.worker.removeEventListener("error", this.handleError);
  }
}
