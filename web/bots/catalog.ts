import { createBuaaMontecarloBot } from "./buaa-montecarlo.ts";
import { bot as claudeAi } from "./claude-ai.ts";
import { createCoopBot } from "./coop.ts";
import { createFelixKeriBot } from "./felix-keri.ts";
import { bot as felixPink5 } from "./felix-pink5.ts";
import { bot as greedy } from "./greedy.ts";
import { bot as randomBot } from "./random.ts";
import { bot as triwNormal } from "./triw-normal.ts";
import type { Bot } from "./types.ts";
import { createUctMctsBot } from "./uct-mcts.ts";
import { createValuePimcBot } from "./value-pimc.ts";
import { createWillClever, createWillMax, createWillMin, createWillRandom } from "./will-heuristic.ts";

export interface BotOptions {
  budgetScale?: number;
}

type BotFactory = (options: BotOptions) => Bot;

const scaled = (base: number, options: BotOptions): number => base * (options.budgetScale ?? 1);

const FACTORIES: Record<string, BotFactory> = {
  round_rollout: (options) => createBuaaMontecarloBot({ budgetMs: scaled(1800, options) }),
  tanh_margin: () => claudeAi,
  five_obsessed: () => felixPink5,
  extremes_gift: () => createFelixKeriBot(true),
  coop: (options) => createCoopBot({ budgetMs: scaled(250, options) }),
  greedy: () => greedy,
  random: () => randomBot,
  possession_rules: () => triwNormal,
  uct_mcts: (options) => createUctMctsBot({ budgetMs: scaled(1800, options) }),
  value_rollout: (options) => createValuePimcBot({ budget: scaled(5000, options) / 1000 }),
  weighted_sum: () => createWillClever(),
  high_sum: () => createWillMax(),
  low_sum: () => createWillMin(),
  uniform_moves: () => createWillRandom(),
};

export const BOT_NAMES = Object.keys(FACTORIES).toSorted();

export const createBot = (name: string, options: BotOptions = {}): Bot => {
  const factory = FACTORIES[name];
  if (factory === undefined) {
    throw new Error(`unknown bot: ${name}`);
  }
  return factory(options);
};
