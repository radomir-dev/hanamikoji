import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

import { fullDeck } from "./cards.ts";
import { Random } from "./rng.ts";

interface ShuffleFixture {
  seed: number;
  deck: number[];
  shuffled: number[];
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const isNumberArray = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every((item) => typeof item === "number");

const isShuffle = (value: unknown): value is ShuffleFixture =>
  isRecord(value) && typeof value.seed === "number" && isNumberArray(value.deck) && isNumberArray(value.shuffled);

const loadShuffles = (): ShuffleFixture[] => {
  const raw: unknown = JSON.parse(
    readFileSync(path.join(import.meta.dirname, "../../tests/fixtures/engine-parity.json"), "utf-8")
  );
  if (!isRecord(raw) || !Array.isArray(raw.shuffles)) {
    throw new Error("invalid engine parity fixture");
  }
  const fixtures: ShuffleFixture[] = [];
  for (const item of raw.shuffles) {
    if (!isShuffle(item)) {
      throw new Error("invalid shuffle fixture");
    }
    fixtures.push(item);
  }
  return fixtures;
};

await test("seeded shuffles match Python for the same deck", () => {
  for (const fixture of loadShuffles()) {
    const deck = fullDeck();
    new Random(fixture.seed).shuffle(deck);
    assert.deepStrictEqual(deck, fixture.shuffled, `seed ${fixture.seed}`);
    assert.deepStrictEqual(fixture.deck, fullDeck());
  }
});

await test("a cloned generator continues the same sequence", () => {
  const source = new Random(42);
  const copy = source.clone();
  const first = fullDeck();
  const second = fullDeck();
  source.shuffle(first);
  copy.shuffle(second);
  assert.deepStrictEqual(second, first);

  const left = Array.from({ length: 20 }, (_, index) => index);
  const right = [...left];
  source.shuffle(left);
  copy.shuffle(right);
  assert.deepStrictEqual(right, left);
});

await test("randrange stays within its bound across draws", () => {
  const rng = new Random(7);
  for (let index = 0; index < 200; index += 1) {
    const value = rng.randrange(7);
    assert.ok(value >= 0 && value < 7);
  }
});
