import type { Random } from "../engine/rng.ts";
import type { Game } from "../engine/rules.ts";
import { cloneGame } from "../engine/sampling.ts";
import { ACTION_NAMES, otherSeat } from "../engine/types.ts";
import type { Action, ActionName, Offer, Seat } from "../engine/types.ts";
import { envInt } from "./value-pimc-env.ts";
import { encode } from "./value-pimc-features.ts";
import { greedyOnOffer } from "./value-pimc-greedy.ts";
import { predict } from "./value-pimc-model.ts";
import type { Network } from "./value-pimc-model.ts";

const MAX_ROLLOUT_STEPS = 200;
const ROLLOUT_ACTIONS = 2;

export interface RolloutContext {
  hero: Seat;
  network: Network;
  endRound: number;
  rng: Random;
}

const compareNumbers = (left: number, right: number): number => left - right;

const CUTOFF = envInt("VB_CUTOFF", -1);

const pick = <T>(items: readonly T[], rng: Random): T => {
  const picked = items[rng.randrange(items.length)];
  if (picked === undefined) {
    throw new Error("empty choice list");
  }
  return picked;
};

const sampleCards = (cards: readonly number[], count: number, rng: Random): number[] => {
  const pool = [...cards];
  const total = pool.length;
  const result: number[] = [];
  for (let index = 0; index < count; index += 1) {
    const target = rng.randrange(total - index);
    const picked = pool[target];
    const last = pool[total - index - 1];
    if (picked === undefined || last === undefined) {
      throw new Error("empty hand");
    }
    result.push(picked);
    pool[target] = last;
  }
  return result;
};

const randomOfKind = (kind: ActionName, hand: number[], rng: Random): Action => {
  if (kind === "secret") {
    return { action: "secret", card: pick(hand, rng) };
  }
  if (kind === "trade_off") {
    return { action: "trade_off", cards: sampleCards(hand, 2, rng).toSorted(compareNumbers) };
  }
  if (kind === "gift") {
    return { action: "gift", cards: sampleCards(hand, 3, rng).toSorted(compareNumbers) };
  }
  const cards = sampleCards(hand, 4, rng);
  rng.shuffle(cards);
  return {
    action: "competition",
    groups: [cards.slice(0, 2).toSorted(compareNumbers), cards.slice(2, 4).toSorted(compareNumbers)],
  };
};

export const randomAction = (game: Game, seat: Seat, rng: Random): Action => {
  const available = ACTION_NAMES.filter((name) => !game.used[seat].has(name)).toSorted();
  const hand = game.hands[seat].toSorted(compareNumbers);
  return randomOfKind(pick(available, rng), hand, rng);
};

const offerFromGame = (game: Game): Offer => {
  const { pending } = game;
  if (pending === null) {
    throw new Error("no pending offer");
  }
  if (pending.kind === "gift") {
    return { kind: "gift", cards: [...pending.cards] };
  }
  return {
    kind: "competition",
    groups: [[...(pending.groups[0] ?? [])], [...(pending.groups[1] ?? [])]],
  };
};

export const leafValue = (game: Game, context: RolloutContext): number => {
  if (game.winner !== null) {
    if (game.winner === -1) {
      return 0.5;
    }
    return game.winner === context.hero ? 1 : 0;
  }
  const own = predict(encode(game.view(context.hero)), context.network);
  const other = predict(encode(game.view(otherSeat(context.hero))), context.network);
  return 0.5 * (own + 1 - other);
};

const waitingSeat = (game: Game): Seat => {
  const { waiting } = game;
  if (waiting === null) {
    throw new Error("no waiting seat");
  }
  return waiting.seat;
};

const resolvePending = (game: Game): void => {
  const chooser = waitingSeat(game);
  game.applyChoice(chooser, greedyOnOffer(game.view(chooser), offerFromGame(game)));
};

export const rolloutValue = (game: Game, context: RolloutContext): number => {
  let actions = 0;
  for (let step = 0; step < MAX_ROLLOUT_STEPS; step += 1) {
    if (game.winner !== null || game.round !== context.endRound) {
      return leafValue(game, context);
    }
    if (CUTOFF >= 0 && actions >= CUTOFF && game.pending === null) {
      return leafValue(game, context);
    }
    if (game.pending !== null) {
      resolvePending(game);
      continue;
    }
    if (actions >= ROLLOUT_ACTIONS) {
      return leafValue(game, context);
    }
    const seat = waitingSeat(game);
    game.applyAction(seat, randomAction(game, seat, context.rng));
    actions += 1;
  }
  return leafValue(game, context);
};

export const candidateValue = (
  world: Game,
  candidate: Action | number,
  choose: boolean,
  context: RolloutContext
): number => {
  const game = cloneGame(world);
  if (choose) {
    game.applyChoice(context.hero, candidate);
  } else {
    game.applyAction(context.hero, candidate);
  }
  return rolloutValue(game, context);
};
