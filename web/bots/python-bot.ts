import type { BotSpec } from "./match.ts";
import { ProcessTransport } from "./process-transport.ts";

export interface RegistryEntry {
  name: string;
  command: string[];
  timeout?: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.length > 0 && value.every((item) => typeof item === "string");

const parseEntry = (value: unknown, index: number): RegistryEntry => {
  if (!isRecord(value) || typeof value.name !== "string") {
    throw new Error(`bot entry ${index} needs a string name`);
  }
  if (!isStringArray(value.command)) {
    throw new Error(`bot ${value.name} needs a non-empty string command list`);
  }
  if (value.timeout !== undefined && (typeof value.timeout !== "number" || !(value.timeout > 0))) {
    throw new Error(`bot ${value.name} has an invalid timeout`);
  }
  if (value.timeout === undefined) {
    return { name: value.name, command: value.command };
  }
  return { name: value.name, command: value.command, timeout: value.timeout };
};

export const parseRegistry = (value: unknown): RegistryEntry[] => {
  if (!Array.isArray(value)) {
    throw new TypeError("bot registry must be a list");
  }
  return value.map((entry, index) => parseEntry(entry, index));
};

export const pythonBotSpec = (entry: RegistryEntry, cwd: string, defaultTimeoutMs: number): BotSpec => ({
  name: entry.name,
  timeoutMs: entry.timeout === undefined ? defaultTimeoutMs : Math.round(entry.timeout * 1000),
  open: () => new ProcessTransport(entry.command, cwd),
});
