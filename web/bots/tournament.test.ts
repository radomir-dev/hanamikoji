import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

import { actionsFromHand } from "../engine/moves.ts";
import { botTransport, loadBotSpec } from "./local-bot.ts";
import type { BotSpec, MatchResult } from "./match.ts";
import { playMatch } from "./match.ts";
import { parseRegistry, pythonBotSpec } from "./python-bot.ts";
import type { SeriesOutcome } from "./tournament.ts";
import { runSeries, seriesSchedule, summariseSeries } from "./tournament.ts";
import type { Bot } from "./types.ts";

const ROOT = path.resolve(import.meta.dirname, "../..");

const firstLegalBot: Bot = {
  name: "ts-first",
  version: "1",
  chooseAction: (state) => {
    const [action] = actionsFromHand(state.hand, state.actions_available);
    if (!action) {
      throw new Error("no legal action");
    }
    return action;
  },
  respondOffer: () => 0,
};

const botSpec = (bot: Bot): BotSpec => ({ name: bot.name, open: () => botTransport(bot) });

const subprocessRandom = (): BotSpec =>
  pythonBotSpec({ name: "random", command: ["node", "web/bots/serve-bot.ts", "random"] }, ROOT, 5000);

const syntheticOutcome = (tsWon: boolean, reason: "normal" | "forfeit" = "normal"): SeriesOutcome => {
  const result: MatchResult = {
    seed: 1,
    bots: ["ts", "python"],
    winnerSeat: tsWon ? 0 : 1,
    winner: tsWon ? "ts" : "python",
    reason,
    detail: "",
    rounds: 1,
    score: [0, 0],
    geishas: [0, 0],
    moves: [],
  };
  return { tsSeat: 0, result };
};

const outcomes = (wins: number, normalLosses: number, forfeitLosses = 0): SeriesOutcome[] => [
  ...Array.from({ length: wins }, () => syntheticOutcome(true)),
  ...Array.from({ length: normalLosses }, () => syntheticOutcome(false)),
  ...Array.from({ length: forfeitLosses }, () => syntheticOutcome(false, "forfeit")),
];

await test("a TypeScript bot plays a complete match against a Python bot", async () => {
  const result = await playMatch([botSpec(firstLegalBot), subprocessRandom()], { seed: 1, timeoutMs: 5000 });
  assert.equal(result.reason, "normal", result.detail);
  assert.ok(result.moves.length > 0);
  assert.equal(result.bots[0], "ts-first");
});

await test("a missing Python command forfeits the handshake", async () => {
  const missing = pythonBotSpec({ name: "missing", command: ["definitely-not-a-binary-xyz"] }, ROOT, 1000);
  const result = await playMatch([missing, botSpec(firstLegalBot)], { seed: 1, timeoutMs: 1000 });
  assert.equal(result.reason, "forfeit");
  assert.equal(result.winnerSeat, 1);
  assert.match(result.detail, /^seat 0: handshake: cannot start bot:/u);
});

await test("invalid output from a Python command forfeits the handshake", async () => {
  const garbage = pythonBotSpec(
    { name: "garbage", command: ["python3", "-c", "print('not json', flush=True)"] },
    ROOT,
    1000
  );
  const result = await playMatch([garbage, botSpec(firstLegalBot)], { seed: 1, timeoutMs: 1000 });
  assert.equal(result.reason, "forfeit");
  assert.equal(result.winnerSeat, 1);
  assert.match(result.detail, /^seat 0: handshake: invalid JSON:/u);
});

await test("the series schedule alternates seats and increments seeds", () => {
  const schedule = seriesSchedule(4, 10);
  const rows = schedule.map((game) => [game.index, game.seed, game.tsSeat]);
  assert.deepStrictEqual(rows, [
    [0, 10, 0],
    [1, 11, 1],
    [2, 12, 0],
    [3, 13, 1],
  ]);
  assert.throws(() => seriesSchedule(0, 1), /positive integer/u);
});

await test("series summary applies the noise margin and forfeit gate", () => {
  const fair = summariseSeries(outcomes(100, 100));
  assert.equal(fair.games, 200);
  assert.equal(fair.scoreRate, 0.5);
  assert.equal(fair.withinNoise, true);
  assert.equal(fair.passed, true);

  const skewed = summariseSeries(outcomes(140, 60));
  assert.equal(skewed.withinNoise, false);
  assert.equal(skewed.passed, false);

  const forfeited = summariseSeries(outcomes(100, 99, 1));
  assert.equal(forfeited.withinNoise, true);
  assert.equal(forfeited.tsForfeits, 1);
  assert.equal(forfeited.passed, false);
});

await test("a bot series runs alternating seats against a Python bot", async () => {
  const summary = await runSeries(botSpec(firstLegalBot), subprocessRandom(), {
    games: 4,
    seed: 20,
    timeoutMs: 5000,
    jobs: 2,
  });
  assert.equal(summary.games, 4);
  assert.equal(summary.wins + summary.draws + summary.losses, 4);
  assert.equal(summary.tsForfeits + summary.opponentForfeits, 0);
  assert.equal(summary.standardError, 0.25);
});

await test("loadBotSpec imports a TS bot module and rejects invalid exports", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "hanamikoji-bot-"));
  try {
    const modulePath = path.join(directory, "bot.ts");
    const movesUrl = pathToFileURL(path.join(ROOT, "web/engine/moves.ts")).href;
    const source = `import { actionsFromHand } from ${JSON.stringify(movesUrl)};
export const bot = {
  name: "temp-bot",
  version: "1",
  chooseAction: (state) => actionsFromHand(state.hand, state.actions_available)[0],
  respondOffer: () => 0,
};
`;
    await writeFile(modulePath, source);
    const spec = await loadBotSpec(modulePath);
    assert.equal(spec.name, "temp-bot");
    const result = await playMatch([spec, subprocessRandom()], { seed: 2, timeoutMs: 5000 });
    assert.equal(result.reason, "normal", result.detail);

    const invalidPath = path.join(directory, "invalid.ts");
    await writeFile(invalidPath, "export const bot = { name: 1 };\n");
    await assert.rejects(loadBotSpec(invalidPath), /must export a bot object/u);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

await test("the bot registry parser validates entries", () => {
  const parsed = parseRegistry([{ name: "random", command: ["python3", "-m", "bots.random_bot"] }]);
  assert.equal(parsed[0]?.name, "random");
  assert.throws(() => parseRegistry([{ name: "broken", command: [] }]), /non-empty string command/u);
  assert.throws(() => parseRegistry([{ name: "broken", command: ["python3"], timeout: 0 }]), /invalid timeout/u);
});
