import { ACTION_NAMES, GEISHA_VALUES } from "../engine/types.ts";
import type { PlayerView } from "../engine/types.ts";

const GEISHAS = GEISHA_VALUES.length;
const PER_GEISHA = 9;
const GLOBAL = 22;
export const FEATURE_DIM = GEISHAS * PER_GEISHA + GLOBAL;

const countCard = (cards: readonly number[], card: number): number =>
  cards.reduce((total, item) => total + (item === card ? 1 : 0), 0);

const countAt = (counts: readonly number[] | undefined, geisha: number): number => counts?.[geisha] ?? 0;

const geishaRow = (view: PlayerView, hero: number, geisha: number): number[] => {
  const opp = 1 - hero;
  const owner = view.geisha_owner[geisha] ?? -1;
  return [
    countAt(view.public[hero], geisha),
    countAt(view.public[opp], geisha),
    countCard(view.hand, geisha),
    view.secret === geisha ? 1 : 0,
    countCard(view.discards, geisha),
    countAt(view.unseen_counts, geisha),
    owner === hero ? 1 : 0,
    owner === opp ? 1 : 0,
    countAt(view.geisha_values, geisha) / 5,
  ];
};

const geishaFeatures = (view: PlayerView, hero: number): number[] => {
  const features: number[] = [];
  for (let geisha = 0; geisha < GEISHAS; geisha += 1) {
    features.push(...geishaRow(view, hero, geisha));
  }
  return features;
};

const binaryFlags = (names: readonly string[], present: Set<string>): number[] =>
  names.map((name) => (present.has(name) ? 1 : 0));

const globalFeatures = (view: PlayerView, hero: number): number[] => {
  const opp = 1 - hero;
  const owners = view.geisha_owner;
  const countOwner = (seat: number): number => owners.reduce((total, item) => total + (item === seat ? 1 : 0), 0);
  const available = new Set(view.actions_available);
  const usedHero = new Set(view.actions_used[hero]);
  const usedOpp = new Set(view.actions_used[opp]);
  return [
    view.round / 3,
    view.turns_taken / 8,
    (view.score[hero] ?? 0) / 20,
    (view.score[opp] ?? 0) / 20,
    countOwner(hero) / 7,
    countOwner(opp) / 7,
    view.first_player === hero ? 1 : 0,
    view.active_player === hero ? 1 : 0,
    view.draw_pile_remaining / 12,
    view.hand.length / 8,
    ...binaryFlags(ACTION_NAMES, available),
    ...binaryFlags(ACTION_NAMES, usedHero),
    ...binaryFlags(ACTION_NAMES, usedOpp),
  ];
};

export const encode = (view: PlayerView): number[] => {
  const hero = view.player;
  const values = [...geishaFeatures(view, hero), ...globalFeatures(view, hero)];
  if (values.length !== FEATURE_DIM) {
    throw new Error(`feature length ${values.length} != ${FEATURE_DIM}`);
  }
  return values.map((value) => Math.fround(value));
};
