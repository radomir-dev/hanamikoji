export type LogKind = "uploaded" | "played";

export interface LogStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

export interface LogMeta {
  id: string;
  table_id: string | null;
  players: string[];
  kind: LogKind;
  savedAt: string;
}

interface StoredLog extends LogMeta {
  raw: Record<string, unknown>;
}

export type LogStoreError = "quota" | "corrupt" | "unavailable" | "invalid";

export type AddLogResult =
  | { ok: true; id: string; duplicate: boolean; entries: LogMeta[] }
  | { ok: false; reason: LogStoreError; entries: LogMeta[] };

export const LOG_STORE_KEY = "hanamikoji.logs";
const VERSION = 1;
const MAX_ENTRIES = 10;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

const isLogKind = (value: unknown): value is LogKind => value === "uploaded" || value === "played";

const isStoredLog = (value: unknown): value is StoredLog =>
  isRecord(value) &&
  typeof value.id === "string" &&
  (value.table_id === null || typeof value.table_id === "string") &&
  isStringArray(value.players) &&
  isLogKind(value.kind) &&
  typeof value.savedAt === "string" &&
  isRecord(value.raw);

interface StoreFile {
  version: number;
  entries: StoredLog[];
}

const isStoreFile = (value: unknown): value is StoreFile =>
  isRecord(value) && value.version === VERSION && Array.isArray(value.entries) && value.entries.every(isStoredLog);

const browserStorage = (): LogStorage | null => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

const isQuotaError = (error: unknown): boolean =>
  isRecord(error) &&
  (error.name === "QuotaExceededError" ||
    error.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
    error.code === 22 ||
    error.code === 1014);

type ReadResult = { ok: true; entries: StoredLog[] } | { ok: false };

const readStore = (storage: LogStorage | null): ReadResult => {
  if (storage === null) {
    return { ok: false };
  }
  let text: string | null;
  try {
    text = storage.getItem(LOG_STORE_KEY);
  } catch {
    return { ok: false };
  }
  if (text === null || text === "") {
    return { ok: true, entries: [] };
  }
  try {
    const parsed: unknown = JSON.parse(text);
    return isStoreFile(parsed) ? { ok: true, entries: parsed.entries } : { ok: false };
  } catch {
    return { ok: false };
  }
};

type WriteOutcome = "ok" | "quota" | "unavailable";

const writeStore = (storage: LogStorage, entries: StoredLog[]): WriteOutcome => {
  try {
    storage.setItem(LOG_STORE_KEY, JSON.stringify({ version: VERSION, entries }));
    return "ok";
  } catch (error) {
    return isQuotaError(error) ? "quota" : "unavailable";
  }
};

const meta = (entries: StoredLog[]): LogMeta[] =>
  entries.map(({ id, table_id, players, kind, savedAt }) => ({ id, table_id, players, kind, savedAt }));

const canonical = (value: unknown): string => {
  if (Array.isArray(value)) {
    return `[${value.map(canonical).join(",")}]`;
  }
  if (isRecord(value)) {
    const fields = Object.keys(value)
      .toSorted()
      .map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`);
    return `{${fields.join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
};

const hashString = (text: string): string => {
  let first = 5381;
  let second = 52_711;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.codePointAt(index) ?? 0;
    first = (first * 33 + code) % 4_294_967_291;
    second = (second * 31 + code) % 2_147_483_647;
  }
  return `${first.toString(16).padStart(8, "0")}${second.toString(16).padStart(8, "0")}`;
};

const packetTableId = (packet: unknown): string | null => {
  if (!isRecord(packet)) {
    return null;
  }
  const value = packet.table_id;
  if (typeof value === "string" && value !== "") {
    return value;
  }
  return typeof value === "number" ? String(value) : null;
};

const tableId = (raw: Record<string, unknown>): string | null => {
  const { data } = raw;
  if (!isRecord(data) || !Array.isArray(data.logs) || data.logs.length === 0) {
    return null;
  }
  const ids = new Set<string>();
  for (const packet of data.logs) {
    const id = packetTableId(packet);
    if (id === null) {
      return null;
    }
    ids.add(id);
  }
  return ids.size === 1 ? (ids.values().next().value ?? null) : null;
};

const rawPlayers = (raw: Record<string, unknown>): unknown => {
  const container = raw.format === "hanamikoji-play" ? raw.game_data : raw.data;
  return isRecord(container) ? container.players : null;
};

const playerName = (player: Record<string, unknown>): string => {
  const value = player.name ?? player.id ?? "";
  if (typeof value === "string") {
    return value;
  }
  return typeof value === "number" ? String(value) : "";
};

const playerNames = (raw: Record<string, unknown>): string[] => {
  const players = rawPlayers(raw);
  if (!Array.isArray(players)) {
    return [];
  }
  return players.flatMap((player) => (isRecord(player) ? [playerName(player)] : []));
};

const entryIdentity = (raw: Record<string, unknown>): { id: string; table_id: string | null } => {
  const table = tableId(raw);
  if (table !== null) {
    return { id: `table-${table}`, table_id: table };
  }
  return { id: `hash-${hashString(canonical(raw))}`, table_id: null };
};

const makeEntry = (raw: Record<string, unknown>, kind: LogKind): StoredLog => {
  const { id, table_id } = entryIdentity(raw);
  return { id, table_id, players: playerNames(raw), kind, savedAt: new Date().toISOString(), raw };
};

export const list = (storage: LogStorage | null = browserStorage()): LogMeta[] => {
  const current = readStore(storage);
  return current.ok ? meta(current.entries) : [];
};

export const getRaw = (id: string, storage: LogStorage | null = browserStorage()): unknown => {
  const current = readStore(storage);
  return current.ok ? current.entries.find((item) => item.id === id)?.raw : undefined;
};

export const add = (raw: unknown, kind: LogKind, storage: LogStorage | null = browserStorage()): AddLogResult => {
  if (storage === null) {
    return { ok: false, reason: "unavailable", entries: [] };
  }
  if (!isRecord(raw)) {
    return { ok: false, reason: "invalid", entries: list(storage) };
  }
  const current = readStore(storage);
  if (!current.ok) {
    return { ok: false, reason: "corrupt", entries: [] };
  }
  const entry = makeEntry(raw, kind);
  const duplicate = current.entries.some((item) => item.id === entry.id);
  const next = [entry, ...current.entries.filter((item) => item.id !== entry.id)].slice(0, MAX_ENTRIES);
  const outcome = writeStore(storage, next);
  if (outcome !== "ok") {
    return { ok: false, reason: outcome, entries: meta(current.entries) };
  }
  return { ok: true, id: entry.id, duplicate, entries: meta(next) };
};

export const remove = (id: string, storage: LogStorage | null = browserStorage()): LogMeta[] => {
  const current = readStore(storage);
  if (!current.ok || storage === null) {
    return [];
  }
  const next = current.entries.filter((item) => item.id !== id);
  return writeStore(storage, next) === "ok" ? meta(next) : meta(current.entries);
};
