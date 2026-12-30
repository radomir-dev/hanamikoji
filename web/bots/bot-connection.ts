import type { Offer, PlayerView } from "../engine/types.ts";
import { BotTimeoutError } from "./bot-timeout-error.ts";
import { BotError, toBotError } from "./errors.ts";
import { parseHelloReply, parseReply } from "./protocol.ts";
import type {
  BotConnectionOptions,
  BotReply,
  BotRequest,
  BotTransport,
  GameOverMessage,
  PendingHello,
  PendingReply,
  RequestPayload,
} from "./types.ts";
import { MIN_STARTUP_TIMEOUT_MS, PROTOCOL_VERSION } from "./types.ts";

export class BotConnection {
  private readonly transport: BotTransport;
  private readonly timeoutMs: number;
  private readonly startupTimeoutMs: number;
  private readonly initialName: string;
  private nextId = 1;
  private botName = "";
  private botVersion = "";
  private pending: PendingReply | null = null;
  private helloPending: PendingHello | null = null;
  private failure: BotError | null = null;

  constructor(transport: BotTransport, options: BotConnectionOptions) {
    this.transport = transport;
    this.timeoutMs = options.timeoutMs;
    this.startupTimeoutMs = options.startupTimeoutMs ?? Math.max(options.timeoutMs, MIN_STARTUP_TIMEOUT_MS);
    this.initialName = options.name ?? "bot";
    transport.onMessage((message) => {
      this.handleMessage(message);
    });
    transport.onFailure((message) => {
      this.fail(new BotError(message));
    });
  }

  get name(): string {
    return this.botName || this.initialName;
  }

  get version(): string {
    return this.botVersion;
  }

  async start(): Promise<void> {
    if (this.failure) {
      throw this.failure;
    }
    await this.awaitHello();
  }

  async chooseAction(state: PlayerView): Promise<unknown> {
    return await this.request({ type: "choose_action", state }, "action").then((reply) => reply.action);
  }

  async respondOffer(state: PlayerView, offer: Offer): Promise<unknown> {
    return await this.request({ type: "respond_offer", state, offer }, "choice").then((reply) => reply.choice);
  }

  finish(message: Omit<GameOverMessage, "type">): void {
    try {
      this.transport.send({ type: "game_over", ...message });
    } catch (error) {
      this.failure ??= toBotError(error);
    }
    this.close();
  }

  close(): void {
    this.clearHello();
    this.clearPending();
    this.transport.close();
  }

  private async awaitHello(): Promise<void> {
    const deferred = Promise.withResolvers<undefined>();
    const timer = setTimeout(() => {
      this.fail(this.timeout(this.startupTimeoutMs));
    }, this.startupTimeoutMs);
    this.helloPending = { resolve: deferred.resolve, reject: deferred.reject, timer };
    try {
      this.send({ type: "hello", protocol: PROTOCOL_VERSION, time_limit_ms: this.timeoutMs });
    } catch (error) {
      this.fail(toBotError(error));
    }
    await deferred.promise;
  }

  private async request(payload: RequestPayload, expectedType: "action" | "choice"): Promise<Record<string, unknown>> {
    if (this.failure) {
      throw this.failure;
    }
    if (this.pending) {
      throw new BotError("another request is already pending");
    }
    const id = this.nextId;
    this.nextId += 1;
    const deferred = Promise.withResolvers<Record<string, unknown>>();
    const timer = setTimeout(() => {
      this.fail(this.timeout(this.timeoutMs));
    }, this.timeoutMs);
    this.pending = { id, expectedType, resolve: deferred.resolve, reject: deferred.reject, timer };
    try {
      this.send({ ...payload, id });
    } catch (error) {
      this.fail(toBotError(error));
    }
    return await deferred.promise;
  }

  private send(message: BotRequest): void {
    try {
      this.transport.send(message);
    } catch (error) {
      throw toBotError(error);
    }
  }

  private timeout(timeoutMs: number): BotTimeoutError {
    return new BotTimeoutError(`${this.name} timed out after ${(timeoutMs / 1000).toFixed(2)}s`);
  }

  private handleMessage(message: unknown): void {
    if (this.helloPending) {
      this.settleHello(message);
      return;
    }
    if (this.pending) {
      this.settlePending(message);
    }
  }

  private settleHello(message: unknown): void {
    const pending = this.clearHello();
    if (!pending) {
      return;
    }
    try {
      const reply: BotReply = parseHelloReply(message);
      this.botName = reply.name || this.initialName;
      this.botVersion = reply.version;
      pending.resolve(undefined);
    } catch (error) {
      const failure = toBotError(error);
      this.failure = failure;
      pending.reject(failure);
    }
  }

  private settlePending(message: unknown): void {
    const pending = this.clearPending();
    if (!pending) {
      return;
    }
    try {
      pending.resolve(parseReply(message, pending.id, pending.expectedType));
    } catch (error) {
      pending.reject(toBotError(error));
    }
  }

  private clearHello(): PendingHello | null {
    const pending = this.helloPending;
    this.helloPending = null;
    if (pending) {
      clearTimeout(pending.timer);
    }
    return pending;
  }

  private clearPending(): PendingReply | null {
    const { pending } = this;
    this.pending = null;
    if (pending) {
      clearTimeout(pending.timer);
    }
    return pending;
  }

  private fail(error: BotError): void {
    const failure = this.failure ?? error;
    this.failure = failure;
    const hello = this.clearHello();
    if (hello) {
      hello.reject(failure);
    }
    const pending = this.clearPending();
    if (pending) {
      pending.reject(failure);
    }
  }
}
