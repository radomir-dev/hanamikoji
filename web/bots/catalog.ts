import { bot as buaaMontecarlo } from "./buaa-montecarlo.ts";
import { bot as claudeAi } from "./claude-ai.ts";
import { bot as coop } from "./coop.ts";
import { createFelixKeriBot } from "./felix-keri.ts";
import { bot as felixPink5 } from "./felix-pink5.ts";
import { bot as greedy } from "./greedy.ts";
import { bot as randomBot } from "./random.ts";
import { bot as triwNormal } from "./triw-normal.ts";
import type { Bot } from "./types.ts";
import { bot as uctMcts } from "./uct-mcts.ts";
import { bot as valueRollout } from "./value-pimc.ts";
import { createWillClever, createWillMax, createWillMin, createWillRandom } from "./will-heuristic.ts";

type BotFactory = () => Bot;

const FACTORIES: Record<string, BotFactory> = {
  round_rollout: () => buaaMontecarlo,
  tanh_margin: () => claudeAi,
  five_obsessed: () => felixPink5,
  extremes_gift: () => createFelixKeriBot(true),
  coop: () => coop,
  greedy: () => greedy,
  random: () => randomBot,
  possession_rules: () => triwNormal,
  uct_mcts: () => uctMcts,
  value_rollout: () => valueRollout,
  weighted_sum: () => createWillClever(),
  high_sum: () => createWillMax(),
  low_sum: () => createWillMin(),
  uniform_moves: () => createWillRandom(),
};

export const BOT_NAMES = Object.keys(FACTORIES).toSorted();

export const createBot = (name: string): Bot => {
  const factory = FACTORIES[name];
  if (factory === undefined) {
    throw new Error(`unknown bot: ${name}`);
  }
  return factory();
};
