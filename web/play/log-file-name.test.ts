import assert from "node:assert/strict";
import test from "node:test";

import { logFileName } from "./log-file-name.ts";
import type { RawPlayLog } from "./session-log.ts";

const rawLog = (overrides: Partial<RawPlayLog> = {}): RawPlayLog => ({
  format: "hanamikoji-play",
  version: 1,
  mode: "human",
  played_at: "2026-12-30T13:30:05+00:00",
  seed: 1,
  max_rounds: 100,
  bot: { name: "round_rollout", version: "", language: "", source: "" },
  opponent: null,
  winner: "human",
  human_won: true,
  reason: "normal",
  error: null,
  score: { human: 11, bot: 8 },
  geishas: { human: 4, bot: 3 },
  game_data: {
    players: [],
    rounds: Array.from({ length: 7 }, (_, number) => ({ number, move_id: number, time: 0, deal: null, events: null })),
  },
  bot_decisions: [],
  ...overrides,
});

await test("human game uses local time with offset, win and round count", () => {
  assert.equal(logFileName(rawLog(), 60), "hanamikoji-2026-12-30T14-30-05+0100-round_rollout-vs-human-win-r7.json");
});

await test("summer and winter offsets shift the stamp", () => {
  const summer = rawLog({ played_at: "2026-07-01T22:30:00+00:00" });
  assert.equal(logFileName(summer, 120), "hanamikoji-2026-07-02T00-30-00+0200-round_rollout-vs-human-win-r7.json");
  assert.match(logFileName(summer, -330), /2026-07-01T17-00-00-0530-/u);
});

await test("loss and draw are reported from the human perspective", () => {
  assert.match(logFileName(rawLog({ winner: "bot", human_won: false }), 0), /-human-loss-r7\.json$/u);
  assert.match(logFileName(rawLog({ winner: "draw", human_won: false }), 0), /-human-draw-r7\.json$/u);
});

await test("bot versus bot uses seats p0 and p1", () => {
  const opponent = { name: "uct_mcts", version: "", language: "", source: "" };
  assert.match(logFileName(rawLog({ mode: "bots", opponent }), 0), /-uct_mcts-p0-r7\.json$/u);
  assert.match(
    logFileName(rawLog({ mode: "bots", opponent, winner: "bot", human_won: false }), 0),
    /-uct_mcts-p1-r7\.json$/u
  );
});

await test("an errored game has no result", () => {
  assert.match(logFileName(rawLog({ reason: "error", error: "boom" }), 0), /-human-r7\.json$/u);
});

await test("special characters and long names are sanitised and capped", () => {
  const name = logFileName(
    rawLog({ bot: { name: `Weird Bot/Name:${"x".repeat(60)}`, version: "", language: "", source: "" } }),
    0
  );
  assert.match(name, /-weird-bot-name-x+-vs-human-/u);
  assert.ok(name.length <= 120);
  assert.match(name, /^[A-Za-z0-9_+.-]+$/u);
});
