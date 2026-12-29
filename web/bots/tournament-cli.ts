import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { loadBotSpec } from "./local-bot.ts";
import type { RegistryEntry } from "./python-bot.ts";
import { parseRegistry, pythonBotSpec } from "./python-bot.ts";
import type { SeriesSummary } from "./tournament.ts";
import { runSeries } from "./tournament.ts";

interface CliOptions {
  tsBot: string;
  pythonBot: string;
  config: string;
  games: number;
  seed: number;
  jobs: number;
  timeoutMs: number;
  maxRounds?: number;
  out?: string;
}

const KNOWN_FLAGS = new Set([
  "--ts-bot",
  "--python-bot",
  "--config",
  "--games",
  "--seed",
  "--timeout",
  "--max-rounds",
  "--jobs",
  "--out",
]);

const parseFlags = (argv: readonly string[]): Map<string, string> => {
  const flags = new Map<string, string>();
  for (let index = 0; index < argv.length; index += 2) {
    const flag = argv[index];
    if (flag === undefined || !KNOWN_FLAGS.has(flag)) {
      throw new Error(`unknown option: ${flag ?? ""}`);
    }
    const value = argv[index + 1];
    if (value === undefined) {
      throw new Error(`missing value for ${flag}`);
    }
    flags.set(flag, value);
  }
  return flags;
};

const requiredFlag = (flags: ReadonlyMap<string, string>, flag: string): string => {
  const value = flags.get(flag);
  if (value === undefined) {
    throw new Error(`missing required option ${flag}`);
  }
  return value;
};

const parseInteger = (raw: string | undefined, flag: string, fallback: number): number => {
  if (raw === undefined) {
    return fallback;
  }
  const value = Number(raw);
  if (!Number.isInteger(value)) {
    throw new TypeError(`invalid ${flag}: ${raw}`);
  }
  return value;
};

const parseDecimal = (raw: string | undefined, flag: string, fallback: number): number => {
  if (raw === undefined) {
    return fallback;
  }
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    throw new TypeError(`invalid ${flag}: ${raw}`);
  }
  return value;
};

const parseMaxRounds = (flags: ReadonlyMap<string, string>): number | undefined => {
  if (!flags.has("--max-rounds")) {
    return undefined;
  }
  const value = parseInteger(flags.get("--max-rounds"), "--max-rounds", 0);
  if (value < 1) {
    throw new Error("--max-rounds must be positive");
  }
  return value;
};

const parseOptions = (argv: readonly string[]): CliOptions => {
  const flags = parseFlags(argv);
  const games = parseInteger(flags.get("--games"), "--games", 200);
  const seed = parseInteger(flags.get("--seed"), "--seed", 1);
  const jobs = parseInteger(flags.get("--jobs"), "--jobs", 1);
  if (games < 1 || jobs < 1) {
    throw new Error("--games and --jobs must be positive");
  }
  const timeoutSeconds = parseDecimal(flags.get("--timeout"), "--timeout", 2);
  if (!(timeoutSeconds > 0)) {
    throw new Error("--timeout must be positive");
  }
  return {
    tsBot: requiredFlag(flags, "--ts-bot"),
    pythonBot: requiredFlag(flags, "--python-bot"),
    config: flags.get("--config") ?? "bots.json",
    games,
    seed,
    jobs,
    timeoutMs: Math.round(timeoutSeconds * 1000),
    maxRounds: parseMaxRounds(flags),
    out: flags.get("--out"),
  };
};

const loadRegistryFile = async (configPath: string): Promise<RegistryEntry[]> => {
  const raw: unknown = JSON.parse(await readFile(configPath, "utf-8"));
  return parseRegistry(raw);
};

const findEntry = (registry: readonly RegistryEntry[], name: string): RegistryEntry => {
  const entry = registry.find((item) => item.name === name);
  if (!entry) {
    throw new Error(`unknown Python bot: ${name}`);
  }
  return entry;
};

const formatSummary = (label: string, summary: SeriesSummary): string => {
  const score = summary.scoreRate.toFixed(3);
  const margin = summary.margin.toFixed(3);
  const verdict = summary.passed ? "PASS" : "FAIL";
  const forfeits = `${summary.tsForfeits} (opponent ${summary.opponentForfeits})`;
  return `${label}: ${summary.games} games, W ${summary.wins} D ${summary.draws} L ${summary.losses}, score ${score} +/- ${margin}, forfeits ${forfeits}, ${verdict}`;
};

const writeSummary = async (out: string, summary: SeriesSummary): Promise<void> => {
  const target = path.resolve(out);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, `${JSON.stringify(summary, null, 2)}\n`, "utf-8");
};

const run = async (argv: readonly string[]): Promise<void> => {
  const options = parseOptions(argv);
  const configPath = path.resolve(options.config);
  const registry = await loadRegistryFile(configPath);
  const entry = findEntry(registry, options.pythonBot);
  const tsSpec = await loadBotSpec(options.tsBot);
  const opponent = pythonBotSpec(entry, path.dirname(configPath), options.timeoutMs);
  const summary = await runSeries(tsSpec, opponent, {
    games: options.games,
    seed: options.seed,
    timeoutMs: options.timeoutMs,
    maxRounds: options.maxRounds,
    jobs: options.jobs,
  });
  console.log(formatSummary(`${tsSpec.name} vs ${entry.name}`, summary));
  if (options.out !== undefined) {
    await writeSummary(options.out, summary);
  }
};

try {
  await run(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
