import { Random } from "../engine/rng.ts";
import { ACTION_NAMES } from "../engine/types.ts";
import type { Action, ActionName, Offer, PlayerView } from "../engine/types.ts";
import type { Bot } from "./types.ts";

export type WillMode = "max" | "min" | "clever" | "random";

export interface WillBot extends Bot {
  chooseAction: (state: PlayerView) => Action;
  respondOffer: (state: PlayerView, offer: Offer) => number;
}

const SIZE_BY_ACTION: Record<ActionName, number> = {
  secret: 1,
  trade_off: 2,
  gift: 3,
  competition: 4,
};

const CLEVER_WEIGHTS: Record<number, readonly number[]> = {
  4: [9, 54, 24, 11],
  3: [35, 17, 30, 17],
  2: [38, 14, 24, 22],
  1: [17, 13, 20, 48],
};

interface IndexSelection {
  name: ActionName;
  indices: number[];
}

const availableActions = (view: PlayerView): ActionName[] => {
  const available = new Set(view.actions_available);
  return ACTION_NAMES.filter((name) => available.has(name));
};

const sortedHand = (view: PlayerView): number[] => view.hand.toSorted((a, b) => a - b);

const indexCombinations = (count: number, size: number): number[][] => {
  const results: number[][] = [];
  const walk = (start: number, chosen: number[]): void => {
    if (chosen.length === size) {
      results.push([...chosen]);
      return;
    }
    for (let index = start; index < count; index += 1) {
      chosen.push(index);
      walk(index + 1, chosen);
      chosen.pop();
    }
  };
  walk(0, []);
  return results;
};

const competitionPairings = (combo: readonly number[]): number[][] => {
  const [a = 0, b = 0, c = 0, d = 0] = combo;
  return [
    [a, b, c, d],
    [a, c, b, d],
    [a, d, b, c],
  ];
};

const pushSelections = (selections: IndexSelection[], name: ActionName, combo: number[]): void => {
  if (name === "competition") {
    for (const indices of competitionPairings(combo)) {
      selections.push({ name, indices });
    }
    return;
  }
  selections.push({ name, indices: combo });
};

const randomSelections = (handSize: number, available: readonly ActionName[]): IndexSelection[] => {
  const selections: IndexSelection[] = [];
  for (const name of available) {
    for (const combo of indexCombinations(handSize, SIZE_BY_ACTION[name])) {
      pushSelections(selections, name, combo);
    }
  }
  return selections;
};

const actionFromCards = (name: ActionName, cards: number[]): Action => {
  if (name === "secret") {
    return { action: "secret", card: cards[0] ?? 0 };
  }
  if (name === "trade_off") {
    return { action: "trade_off", cards };
  }
  if (name === "gift") {
    return { action: "gift", cards };
  }
  return { action: "competition", groups: [cards.slice(0, 2), cards.slice(2, 4)] };
};

const actionFromIndices = (hand: readonly number[], selection: IndexSelection): Action => {
  const cards = selection.indices.map((index) => hand[index] ?? 0);
  return actionFromCards(selection.name, cards);
};

const extremeCards = (hand: readonly number[], size: number, maximize: boolean): number[] => {
  const sorted = hand.toSorted((a, b) => a - b);
  return maximize ? sorted.slice(sorted.length - size) : sorted.slice(0, size);
};

const pickAvailable = (available: readonly ActionName[], rng: Random): ActionName => {
  const index = rng.randrange(available.length);
  return available[index] ?? available[0] ?? "secret";
};

const pickWeightedAction = (available: readonly ActionName[], rng: Random): ActionName => {
  const weights = CLEVER_WEIGHTS[available.length] ?? [];
  const entries = available.map((name) => ({ name, weight: weights[SIZE_BY_ACTION[name] - 1] ?? 0 }));
  const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
  let target = rng.randrange(total);
  for (const entry of entries) {
    if (target < entry.weight) {
      return entry.name;
    }
    target -= entry.weight;
  }
  return pickAvailable(available, rng);
};

const randomAction = (hand: readonly number[], available: readonly ActionName[], rng: Random): Action => {
  const selections = randomSelections(hand.length, available);
  const selection = selections[rng.randrange(selections.length)];
  if (!selection) {
    throw new Error("no legal action");
  }
  return actionFromIndices(hand, selection);
};

const chooseActionFor = (mode: WillMode, view: PlayerView, rng: Random): Action => {
  const available = availableActions(view);
  if (available.length === 0) {
    throw new Error("no legal action");
  }
  const hand = sortedHand(view);
  if (mode === "random") {
    return randomAction(hand, available, rng);
  }
  if (mode === "clever") {
    const name = pickWeightedAction(available, rng);
    return actionFromCards(name, extremeCards(hand, SIZE_BY_ACTION[name], true));
  }
  const name = pickAvailable(available, rng);
  return actionFromCards(name, extremeCards(hand, SIZE_BY_ACTION[name], mode === "max"));
};

type ResponseMode = "max" | "min" | "random";

const responseMode = (mode: WillMode): ResponseMode => (mode === "clever" ? "max" : mode);

const lastIndex = (cards: readonly number[]): number => Math.max(cards.length - 1, 0);

const chooseGift = (cards: readonly number[], mode: ResponseMode, rng: Random): number => {
  if (mode === "random") {
    return rng.randrange(cards.length);
  }
  if (mode === "min") {
    return lastIndex(cards);
  }
  let bestIndex = -1;
  let bestValue = 0;
  for (const [index, card] of cards.entries()) {
    if (card > bestValue) {
      bestIndex = index;
      bestValue = card;
    }
  }
  return bestIndex === -1 ? lastIndex(cards) : bestIndex;
};

const sumCards = (cards: readonly number[]): number => cards.reduce((sum, card) => sum + card, 0);

const chooseCompetition = (groups: readonly [number[], number[]], mode: ResponseMode, rng: Random): number => {
  if (mode === "random") {
    return rng.randrange(2);
  }
  const first = sumCards(groups[0]);
  const second = sumCards(groups[1]);
  if (mode === "max") {
    return first > second ? 0 : 1;
  }
  return first < second ? 0 : 1;
};

const chooseOffer = (mode: WillMode, offer: Offer, rng: Random): number => {
  const active = responseMode(mode);
  if (offer.kind === "gift") {
    return chooseGift(offer.cards, active, rng);
  }
  return chooseCompetition(offer.groups, active, rng);
};

const BOT_NAMES: Record<WillMode, string> = {
  max: "high_sum",
  min: "low_sum",
  clever: "weighted_sum",
  random: "uniform_moves",
};

export const createWillBot = (mode: WillMode, seed: number | bigint = 1): WillBot => {
  const rng = new Random(seed);
  return {
    name: BOT_NAMES[mode],
    version: "1",
    chooseAction: (state) => chooseActionFor(mode, state, rng),
    respondOffer: (_state, offer) => chooseOffer(mode, offer, rng),
  };
};

export const createWillMax = (seed: number | bigint = 1): WillBot => createWillBot("max", seed);
export const createWillMin = (seed: number | bigint = 1): WillBot => createWillBot("min", seed);
export const createWillClever = (seed: number | bigint = 1): WillBot => createWillBot("clever", seed);
export const createWillRandom = (seed: number | bigint = 1): WillBot => createWillBot("random", seed);

export const bot: WillBot = createWillMax();
