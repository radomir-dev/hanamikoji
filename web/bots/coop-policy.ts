import { actionsFromHand } from "../engine/moves.ts";
import type { Random } from "../engine/rng.ts";
import type { Action, Offer, PlayerView } from "../engine/types.ts";

const GEISHAS = [0, 1, 2, 3, 4, 5, 6] as const;

const extra = (cards: readonly number[]): number[] => {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const card of cards) {
    counts[card] = (counts[card] ?? 0) + 1;
  }
  return counts;
};

const ZERO = extra([]);

export const TARGET_OWNER = [-1, 0, 1, 0, 1, 1, 0] as const;

const geishaCost = (gap: number, owner: number, marked: number, seat: number): number => {
  if (owner === -1) {
    return 2 * Math.abs(gap);
  }
  if (owner === seat) {
    return 2 * Math.max(0, -gap) + (marked === owner || gap > 0 ? 0 : 1);
  }
  return 2 * Math.max(0, gap);
};

const imbalance = (view: PlayerView, mine: readonly number[], theirs: readonly number[]): number => {
  const seat = view.player;
  const own = view.public[seat === 0 ? 0 : 1];
  const other = view.public[seat === 0 ? 1 : 0];
  let total = 0;
  for (const geisha of GEISHAS) {
    const secret = view.secret === geisha ? 1 : 0;
    const gap = (own[geisha] ?? 0) + (mine[geisha] ?? 0) + secret - (other[geisha] ?? 0) - (theirs[geisha] ?? 0);
    total += geishaCost(gap, TARGET_OWNER[geisha], view.geisha_owner[geisha] ?? -1, seat);
  }
  return total;
};

interface Split {
  chooser: number[];
  giver: number[];
}

export const offerSplits = (offer: Offer): Split[] => {
  if (offer.kind === "gift") {
    return offer.cards.map((card, index) => ({
      chooser: [card],
      giver: offer.cards.filter((_, other) => other !== index),
    }));
  }
  const [first, second] = offer.groups;
  return [
    { chooser: first, giver: second },
    { chooser: second, giver: first },
  ];
};

const offerOf = (action: Action): Offer | null => {
  if (action.action === "gift") {
    return { kind: "gift", cards: action.cards };
  }
  if (action.action === "competition") {
    return { kind: "competition", groups: action.groups };
  }
  return null;
};

const actionScore = (view: PlayerView, action: Action): number => {
  if (action.action === "secret") {
    return imbalance(view, extra([action.card]), ZERO);
  }
  const offer = offerOf(action);
  if (offer === null) {
    return imbalance(view, ZERO, ZERO);
  }
  const outcomes = offerSplits(offer).map((split) => imbalance(view, extra(split.giver), extra(split.chooser)));
  return Math.min(...outcomes);
};

const sample = <T>(items: T[], limit: number | undefined, rng: Random): T[] => {
  if (limit === undefined || items.length <= limit) {
    return items;
  }
  const pool = [...items];
  rng.shuffle(pool);
  return pool.slice(0, limit);
};

const argmin = <T>(items: T[], score: (item: T) => number, rng: Random): T | undefined => {
  let best: T | undefined;
  let bestKey: [number, number] = [Number.POSITIVE_INFINITY, 0];
  for (const item of items) {
    const key: [number, number] = [score(item), rng.randrange(1_000_000)];
    if (key[0] < bestKey[0] || (key[0] === bestKey[0] && key[1] < bestKey[1])) {
      best = item;
      bestKey = key;
    }
  }
  return best;
};

const NEUTRAL = 0;

export const touchesNeutral = (action: Action): boolean => {
  if (action.action === "secret") {
    return action.card === NEUTRAL;
  }
  const cards = action.action === "competition" ? action.groups.flat() : action.cards;
  return cards.includes(NEUTRAL);
};

const isPermitted = (view: PlayerView, action: Action): boolean => {
  if (action.action === "trade_off") {
    return view.actions_available.length === 1;
  }
  return !touchesNeutral(action);
};

const permittedActions = (view: PlayerView): Action[] => {
  const all = actionsFromHand(view.hand, view.actions_available);
  const permitted = all.filter((action) => isPermitted(view, action));
  return permitted.length > 0 ? permitted : all;
};

export const shortlistActions = (view: PlayerView, size: number, rng: Random): Action[] => {
  const scored = permittedActions(view).map((action) => ({
    action,
    key: actionScore(view, action) + rng.randrange(1000) / 1000,
  }));
  return scored
    .toSorted((left, right) => left.key - right.key)
    .slice(0, size)
    .map((item) => item.action);
};

export const chooseCoopAction = (view: PlayerView, rng: Random, limit?: number): Action => {
  const candidates = sample(permittedActions(view), limit, rng);
  const best = argmin(candidates, (action) => actionScore(view, action), rng);
  if (best === undefined) {
    throw new Error("no legal action");
  }
  return best;
};

export const chooseCoopOffer = (view: PlayerView, offer: Offer, rng: Random): number => {
  const indices = offerSplits(offer).map((_, index) => index);
  const splits = offerSplits(offer);
  const best = argmin(
    indices,
    (index) => imbalance(view, extra(splits[index]?.chooser ?? []), extra(splits[index]?.giver ?? [])),
    rng
  );
  return best ?? 0;
};
