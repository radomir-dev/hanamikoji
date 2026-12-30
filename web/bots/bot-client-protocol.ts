export type WorkerReply =
  | { type: "ready"; name: string; version: string }
  | { type: "init_error"; message: string }
  | { type: "action"; id: number; action: unknown }
  | { type: "choice"; id: number; choice: unknown }
  | { type: "error"; id: number; message: string };

export const isWorkerReply = (value: unknown): value is WorkerReply => {
  if (typeof value !== "object" || value === null || !("type" in value) || typeof value.type !== "string") {
    return false;
  }
  return ["ready", "init_error", "action", "choice", "error"].includes(value.type);
};
