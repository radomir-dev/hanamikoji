import { BotError } from "./errors.ts";
import type { HelloReply } from "./types.ts";

export const isMessageObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const parseHelloReply = (value: unknown): HelloReply => {
  if (!isMessageObject(value)) {
    throw new BotError("handshake reply must be an object");
  }
  if (value.name !== undefined && typeof value.name !== "string") {
    throw new BotError("handshake name must be a string");
  }
  if (value.version !== undefined && typeof value.version !== "string") {
    throw new BotError("handshake version must be a string");
  }
  return { name: value.name ?? "", version: value.version ?? "" };
};

export const parseReply = (value: unknown, requestId: number, expectedType: string): Record<string, unknown> => {
  if (!isMessageObject(value) || value.id !== requestId) {
    throw new BotError(`reply does not match request ${requestId}`);
  }
  if (value.type !== expectedType) {
    throw new BotError(`expected reply type '${expectedType}', got '${String(value.type)}'`);
  }
  return value;
};
