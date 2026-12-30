export interface BotMeta {
  name: string;
  language: string;
  source: string;
  timeoutMs: number | null;
  wins: number | null;
  games: number | null;
}

export const BOT_META: readonly BotMeta[] = [
  {
    name: "uct_mcts",
    language: "TypeScript",
    source: "own determinized UCT tree search in web/bots/uct-mcts.ts",
    timeoutMs: 4000,
    wins: 41,
    games: 48,
  },
  {
    name: "round_rollout",
    language: "TypeScript",
    source: "clean-room TypeScript implementation in web/bots/buaa-montecarlo.ts",
    timeoutMs: 4000,
    wins: 39,
    games: 48,
  },
  {
    name: "value_rollout",
    language: "TypeScript",
    source: "own value-network PIMC in web/bots/value-pimc.ts",
    timeoutMs: 10_000,
    wins: 38,
    games: 48,
  },
  {
    name: "possession_rules",
    language: "TypeScript",
    source: "clean-room TypeScript implementation in web/bots/triw-normal.ts",
    timeoutMs: null,
    wins: 32,
    games: 48,
  },
  {
    name: "greedy",
    language: "TypeScript",
    source: "TypeScript implementation in web/bots/greedy.ts",
    timeoutMs: null,
    wins: 31,
    games: 48,
  },
  {
    name: "tanh_margin",
    language: "TypeScript",
    source: "clean-room TypeScript implementation in web/bots/claude-ai.ts",
    timeoutMs: null,
    wins: 29,
    games: 48,
  },
  {
    name: "high_sum",
    language: "TypeScript",
    source: "clean-room TypeScript implementation in web/bots/will-heuristic.ts",
    timeoutMs: null,
    wins: 18,
    games: 48,
  },
  {
    name: "weighted_sum",
    language: "TypeScript",
    source: "clean-room TypeScript implementation in web/bots/will-heuristic.ts",
    timeoutMs: null,
    wins: 17,
    games: 48,
  },
  {
    name: "uniform_moves",
    language: "TypeScript",
    source: "clean-room TypeScript implementation in web/bots/will-heuristic.ts",
    timeoutMs: null,
    wins: 16,
    games: 48,
  },
  {
    name: "extremes_gift",
    language: "TypeScript",
    source: "clean-room TypeScript implementation in web/bots/felix-keri.ts",
    timeoutMs: null,
    wins: 14,
    games: 48,
  },
  {
    name: "low_sum",
    language: "TypeScript",
    source: "clean-room TypeScript implementation in web/bots/will-heuristic.ts",
    timeoutMs: null,
    wins: 14,
    games: 48,
  },
  {
    name: "random",
    language: "TypeScript",
    source: "TypeScript implementation in web/bots/random.ts",
    timeoutMs: null,
    wins: 14,
    games: 48,
  },
  {
    name: "five_obsessed",
    language: "TypeScript",
    source: "clean-room TypeScript implementation in web/bots/felix-pink5.ts",
    timeoutMs: null,
    wins: 9,
    games: 48,
  },
  {
    name: "coop",
    language: "TypeScript",
    source: "own cooperative bot in web/bots/coop.ts that steers rounds toward a no-winner target",
    timeoutMs: 4000,
    wins: null,
    games: null,
  },
];

export const botMeta = (name: string): BotMeta | undefined => BOT_META.find((bot) => bot.name === name);

export const botNames = (): string[] => BOT_META.map((bot) => bot.name);
