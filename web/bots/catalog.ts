import { bot as buaaMontecarlo } from "./buaa-montecarlo.ts";
import { bot as claudeAi } from "./claude-ai.ts";
import { createFelixKeriBot } from "./felix-keri.ts";
import { bot as felixPink5 } from "./felix-pink5.ts";
import { bot as felixRobert } from "./felix-robert.ts";
import { bot as greedy } from "./greedy.ts";
import { bot as pyhanamikoji } from "./pyhanamikoji.ts";
import { bot as randomBot } from "./random.ts";
import { bot as triwNormal } from "./triw-normal.ts";
import type { Bot } from "./types.ts";
import { bot as uctMcts } from "./uct-mcts.ts";
import { createWillClever, createWillMax, createWillMin, createWillRandom } from "./will-heuristic.ts";

type BotFactory = () => Bot;

const FACTORIES: Record<string, BotFactory> = {
  buaa_montecarlo: () => buaaMontecarlo,
  claude_ai: () => claudeAi,
  felix_keri: () => createFelixKeriBot(false),
  felix_pink5: () => felixPink5,
  felix_robert: () => felixRobert,
  felix_smarter_keri: () => createFelixKeriBot(true),
  greedy: () => greedy,
  pyhanamikoji: () => pyhanamikoji,
  random: () => randomBot,
  triw_normal: () => triwNormal,
  uct_mcts: () => uctMcts,
  will_clever: () => createWillClever(),
  will_max: () => createWillMax(),
  will_min: () => createWillMin(),
  will_random: () => createWillRandom(),
};

export const BOT_NAMES = Object.keys(FACTORIES).toSorted();

export const createBot = (name: string): Bot => {
  const factory = FACTORIES[name];
  if (factory === undefined) {
    throw new Error(`unknown bot: ${name}`);
  }
  return factory();
};
