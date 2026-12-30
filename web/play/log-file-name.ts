import type { RawPlayLog } from "./session-log.ts";

const MAX_NAME_PART = 24;
const MAX_LENGTH = 120;
const MINUTE_MS = 60_000;

const pad = (value: number): string => String(value).padStart(2, "0");

const slug = (name: string): string =>
  name
    .toLowerCase()
    .replaceAll(/[^a-z0-9_-]+/gu, "-")
    .slice(0, MAX_NAME_PART);

const stamp = (playedAt: string, offsetMinutes: number): string => {
  const shifted = new Date(new Date(playedAt).getTime() + offsetMinutes * MINUTE_MS);
  const date = `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`;
  const time = `${pad(shifted.getUTCHours())}-${pad(shifted.getUTCMinutes())}-${pad(shifted.getUTCSeconds())}`;
  const sign = offsetMinutes < 0 ? "-" : "+";
  const absolute = Math.abs(offsetMinutes);
  return `${date}T${time}${sign}${pad(Math.floor(absolute / 60))}${pad(absolute % 60)}`;
};

const result = (raw: RawPlayLog): string | null => {
  if (raw.reason === "error") {
    return null;
  }
  if (raw.winner === "draw") {
    return "draw";
  }
  if (raw.mode === "bots") {
    return raw.winner === "human" ? "p0" : "p1";
  }
  return raw.human_won ? "win" : "loss";
};

export const logFileName = (raw: RawPlayLog, offsetMinutes = -new Date(raw.played_at).getTimezoneOffset()): string => {
  const parts = [
    "hanamikoji",
    stamp(raw.played_at, offsetMinutes),
    slug(raw.bot.name),
    "vs",
    slug(raw.opponent?.name ?? "human"),
    result(raw),
    `r${raw.game_data.rounds.length}`,
  ].filter((part): part is string => part !== null && part !== "");
  return `${parts.join("-").slice(0, MAX_LENGTH - ".json".length)}.json`;
};
