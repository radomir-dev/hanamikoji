import assert from "node:assert/strict";
import { test } from "node:test";

import { LOG_STORE_KEY, add, getRaw, list, remove } from "./log-store.ts";
import type { LogStorage } from "./log-store.ts";

class MemoryStorage implements LogStorage {
  readonly values = new Map<string, string>();
  failWrites = false;

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.failWrites) {
      const error = new Error("quota exceeded");
      error.name = "QuotaExceededError";
      throw error;
    }
    this.values.set(key, value);
  }
}

const bgaLog = (table: number) => ({
  data: {
    players: [{ name: "Jas" }, { id: "staszek" }],
    logs: [{ table_id: table, move_id: 1 }],
  },
});

void test("stores table id, player names and raw log", () => {
  const storage = new MemoryStorage();
  const raw = bgaLog(968_845_101);
  const result = add(raw, "uploaded", storage);
  assert.equal(result.ok, true);
  if (!result.ok) {
    return;
  }
  assert.equal(result.id, "table-968845101");
  assert.equal(result.duplicate, false);
  assert.deepEqual(list(storage), [
    {
      id: "table-968845101",
      table_id: "968845101",
      players: ["Jas", "staszek"],
      kind: "uploaded",
      savedAt: list(storage)[0]?.savedAt,
    },
  ]);
  assert.deepEqual(getRaw("table-968845101", storage), raw);
});

void test("hashes logs without a single table id and ignores key order", () => {
  const storage = new MemoryStorage();
  const first = add({ status: 1, data: { players: [], logs: [{ move_id: 1 }] } }, "uploaded", storage);
  const second = add({ data: { logs: [{ move_id: 1 }], players: [] }, status: 1 }, "uploaded", storage);
  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  if (!first.ok || !second.ok) {
    return;
  }
  assert.match(first.id, /^hash-/u);
  assert.equal(first.id, second.id);
  assert.equal(second.duplicate, true);
  assert.equal(list(storage).length, 1);
});

void test("deduplicates by id and moves the entry to the front", () => {
  const storage = new MemoryStorage();
  add(bgaLog(1), "uploaded", storage);
  add(bgaLog(2), "uploaded", storage);
  const again = add(bgaLog(1), "played", storage);
  assert.equal(again.ok, true);
  if (!again.ok) {
    return;
  }
  assert.equal(again.duplicate, true);
  assert.deepEqual(
    list(storage).map((entry) => entry.id),
    ["table-1", "table-2"]
  );
  assert.equal(list(storage)[0]?.kind, "played");
});

void test("trims to the ten newest entries", () => {
  const storage = new MemoryStorage();
  for (let table = 1; table <= 12; table += 1) {
    add(bgaLog(table), "uploaded", storage);
  }
  const entries = list(storage);
  assert.equal(entries.length, 10);
  assert.equal(entries[0]?.id, "table-12");
  assert.equal(entries[9]?.id, "table-3");
});

void test("removes entries by id", () => {
  const storage = new MemoryStorage();
  add(bgaLog(1), "uploaded", storage);
  add(bgaLog(2), "uploaded", storage);
  const remaining = remove("table-1", storage);
  assert.deepEqual(
    remaining.map((entry) => entry.id),
    ["table-2"]
  );
  assert.equal(getRaw("table-1", storage), undefined);
});

void test("refuses to overwrite corrupted storage", () => {
  const storage = new MemoryStorage();
  storage.values.set(LOG_STORE_KEY, "{not json");
  assert.deepEqual(list(storage), []);
  const result = add(bgaLog(1), "uploaded", storage);
  assert.equal(result.ok, false);
  if (result.ok) {
    return;
  }
  assert.equal(result.reason, "corrupt");
  assert.equal(storage.getItem(LOG_STORE_KEY), "{not json");
});

void test("rejects stored data with an unknown version", () => {
  const storage = new MemoryStorage();
  storage.values.set(LOG_STORE_KEY, JSON.stringify({ version: 2, entries: [] }));
  assert.deepEqual(list(storage), []);
});

void test("keeps existing entries when writing hits the quota", () => {
  const storage = new MemoryStorage();
  add(bgaLog(1), "uploaded", storage);
  storage.failWrites = true;
  const result = add(bgaLog(2), "uploaded", storage);
  assert.equal(result.ok, false);
  if (result.ok) {
    return;
  }
  assert.equal(result.reason, "quota");
  assert.deepEqual(
    result.entries.map((entry) => entry.id),
    ["table-1"]
  );
  assert.deepEqual(
    list(storage).map((entry) => entry.id),
    ["table-1"]
  );
});

void test("reports unavailable storage", () => {
  const result = add(bgaLog(1), "uploaded", null);
  assert.equal(result.ok, false);
  if (result.ok) {
    return;
  }
  assert.equal(result.reason, "unavailable");
});
