import type { BotRequest, BotTransport } from "./types.ts";

export const workerTransport = (worker: Worker): BotTransport => ({
  send(message: BotRequest): void {
    worker.postMessage(message, []);
  },
  onMessage(listener: (message: unknown) => void): void {
    worker.addEventListener("message", (event) => {
      listener(event.data);
    });
  },
  onFailure(listener: (message: string) => void): void {
    worker.addEventListener("error", (event) => {
      listener(event.message);
    });
    worker.addEventListener("messageerror", () => {
      listener("worker message could not be deserialized");
    });
  },
  close(): void {
    worker.terminate();
  },
});
