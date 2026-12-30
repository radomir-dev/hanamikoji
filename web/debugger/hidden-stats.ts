import { cardCounts, BOT, HUMAN } from "./debug-game.ts";
import type { DebugGame } from "./debug-game.ts";
import type { BoxState, BoxView, HiddenStats } from "./types.ts";

export const ACTION_COSTS = { secret: 1, trade_off: 2, gift: 3, competition: 4 } as const;

export const deckRemaining = (turnsTaken: number, phase: string): number => {
  if (phase === "setup") {
    return 8;
  }
  return phase === "bot_draw" ? Math.max(0, 8 - turnsTaken) : Math.max(0, 7 - turnsTaken);
};

const combinations = (n: number, k: number): number => {
  if (k < 0 || k > n || n < 0) {
    return 0;
  }
  let result = 1;
  for (let index = 1; index <= Math.min(k, n - k); index += 1) {
    result = (result * (n - index + 1)) / index;
  }
  return result;
};

const atLeastOne = (total: number, copies: number, capacity: number): number => {
  if (capacity === 0 || copies === 0 || total === 0) {
    return 0;
  }
  if (total - copies < capacity) {
    return 1;
  }
  return 1 - combinations(total - copies, capacity) / combinations(total, capacity);
};

const hiddenGroup = (key: string, capacity: number, unseen: number[], total: number) => ({
  key,
  capacity,
  expected: unseen.map((count) => (total > 0 ? Math.round((capacity * count * 1000) / total) / 1000 : 0)),
  probabilities: unseen.map((count) => Math.round(atLeastOne(total, count, capacity) * 10_000) / 10_000),
});

export const hiddenStats = (game: DebugGame, phase: string): HiddenStats | null => {
  if (phase === "setup") {
    return null;
  }
  const unseen = [...game.view(BOT).unseen_counts];
  const total = unseen.reduce((sum, count) => sum + count, 0);
  if (total === 0) {
    return null;
  }
  const deck = deckRemaining(game.turnsTaken, phase);
  const box = 1;
  const secret = game.used[HUMAN].has("secret") && phase !== "game_over" ? 1 : 0;
  const discards = game.used[HUMAN].has("trade_off") ? 2 : 0;
  const hand = total - deck - box - secret - discards;
  if (hand < 0) {
    return null;
  }
  return {
    total,
    groups: [
      hiddenGroup("hand", hand, unseen, total),
      hiddenGroup("secret", secret, unseen, total),
      hiddenGroup("discards", discards, unseen, total),
      hiddenGroup("box", box, unseen, total),
      hiddenGroup("deck", deck, unseen, total),
    ],
  };
};

const percentages = (counts: number[]): number[] => {
  const total = counts.reduce((sum, count) => sum + count, 0);
  if (total === 0) {
    return counts.map(() => 0);
  }
  const exact = counts.map((count) => (count * 100) / total);
  const floors = exact.map((value) => Math.floor(value));
  const remainder = 100 - floors.reduce((sum, value) => sum + value, 0);
  const order = counts
    .map((count, index) => ({ index, fraction: (exact[index] ?? 0) - (floors[index] ?? 0), count }))
    .toSorted((left, right) => {
      if (right.fraction !== left.fraction) {
        return right.fraction - left.fraction;
      }
      if (right.count !== left.count) {
        return right.count - left.count;
      }
      return left.index - right.index;
    });
  for (const item of order.slice(0, remainder)) {
    floors[item.index] = (floors[item.index] ?? 0) + 1;
  }
  return floors;
};

const boxView = (counts: number[]): BoxView & { certain?: number | null } => {
  const shares = percentages(counts);
  const candidates = counts
    .map((count, card) => ({ card, percent: shares[card] ?? 0, count }))
    .filter((item) => item.count > 0)
    .toSorted((left, right) => {
      if (right.percent !== left.percent) {
        return right.percent - left.percent;
      }
      if (right.count !== left.count) {
        return right.count - left.count;
      }
      return left.card - right.card;
    });
  return {
    total: counts.reduce((sum, count) => sum + count, 0),
    candidates,
    certain: candidates.length === 1 ? (candidates[0]?.card ?? null) : null,
  };
};

export const boxState = (game: DebugGame, phase: string): BoxState => {
  const counts =
    game.boxInfo !== null && (phase === "setup" || phase === "game_over")
      ? game.boxInfo
      : { bot: [...game.view(BOT).unseen_counts], opponent: cardCounts(game.hands[HUMAN]) };
  return { bot: boxView(counts.bot), opponent: boxView(counts.opponent) };
};

export const handCounts = (game: DebugGame, phase: string): { human: number; bot: number } => {
  if (phase === "setup") {
    return { human: 6, bot: 6 };
  }
  const spent = [0, 0];
  const started = [0, 0];
  for (const entry of game.history) {
    started[entry.seat] = (started[entry.seat] ?? 0) + 1;
    spent[entry.seat] = (spent[entry.seat] ?? 0) + ACTION_COSTS[entry.action];
  }
  const draws = [...started];
  if (game.waiting.kind === "action") {
    const active = game.activePlayer();
    draws[active] = (draws[active] ?? 0) + 1;
  }
  return {
    human: 6 + (draws[HUMAN] ?? 0) - (spent[HUMAN] ?? 0),
    bot: game.hands[BOT].length,
  };
};
