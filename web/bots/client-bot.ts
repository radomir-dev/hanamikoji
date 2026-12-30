import type { Action, Offer, PlayerView } from "../engine/types.ts";
import { parseAction } from "../engine/validation.ts";
import type { WorkerReply } from "./bot-client-protocol.ts";
import { budgetScale } from "./device-budget.ts";
import { BotError } from "./errors.ts";
import { ReadyWaiter } from "./ready-waiter.ts";
import { ReplyHandler } from "./reply-handler.ts";

export interface ClientBotOptions {
  timeoutMs?: number;
  startupTimeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_STARTUP_TIMEOUT_MS = 15_000;

export class ClientBot {
  readonly name: string;
  readonly version: string;
  private readonly worker: Worker;
  private readonly timeoutMs: number;
  private pending = false;
  private handler: ReplyHandler | null = null;
  private nextId = 1;
  private closed = false;
  private readonly failure: string | null = null;

  private constructor(name: string, version: string, worker: Worker, timeoutMs: number) {
    this.name = name;
    this.version = version;
    this.worker = worker;
    this.timeoutMs = timeoutMs;
  }

  static async create(name: string, options: ClientBotOptions = {}): Promise<ClientBot> {
    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const worker = new Worker(new URL("bot-worker.ts", import.meta.url), { type: "module" });
    const ready = await new ReadyWaiter(worker, name, options.startupTimeoutMs ?? DEFAULT_STARTUP_TIMEOUT_MS).wait(
      budgetScale()
    );
    return new ClientBot(ready.name || name, ready.version, worker, timeoutMs);
  }

  async chooseAction(state: PlayerView): Promise<Action> {
    const reply = await this.request({ type: "choose_action", state }, "action");
    if (reply.type !== "action") {
      throw new BotError("bot returned no action");
    }
    return parseAction(reply.action);
  }

  async respondOffer(state: PlayerView, offer: Offer): Promise<number> {
    const reply = await this.request({ type: "respond_offer", state, offer }, "choice");
    if (reply.type !== "choice") {
      throw new BotError("bot returned no choice");
    }
    if (typeof reply.choice !== "number" || !Number.isInteger(reply.choice)) {
      throw new BotError("bot choice must be an integer");
    }
    return reply.choice;
  }

  close(): void {
    this.closed = true;
    this.pending = false;
    this.handler?.cancel("bot is closed");
    this.handler = null;
    this.worker.terminate();
  }

  private createHandler(id: number, expected: "action" | "choice"): ReplyHandler {
    return new ReplyHandler({
      worker: this.worker,
      id,
      expected,
      timeoutMs: this.timeoutMs,
      name: this.name,
      markDone: () => {
        this.pending = false;
      },
    });
  }

  private assertReady(): void {
    if (this.closed) {
      throw new BotError("bot is closed");
    }
    if (this.failure !== null) {
      throw new BotError(this.failure);
    }
    if (this.pending) {
      throw new BotError("another bot request is pending");
    }
  }

  private async request(message: Record<string, unknown>, expected: "action" | "choice"): Promise<WorkerReply> {
    this.assertReady();
    const id = this.nextId;
    this.nextId += 1;
    this.pending = true;
    const handler = this.createHandler(id, expected);
    this.handler = handler;
    this.worker.postMessage({ ...message, id }, []);
    try {
      return await handler.wait();
    } finally {
      this.pending = false;
      if (this.handler === handler) {
        this.handler = null;
      }
    }
  }
}
