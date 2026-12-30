import { Random } from "../engine/rng.ts";
import { ACTION_NAMES } from "../engine/types.ts";
import type { ActionName, PlayerView } from "../engine/types.ts";
import { chooseOffer, chooseWithNoise } from "./claude-ai-choices.ts";
import type { Bot } from "./types.ts";

const HASH_MOD = 2_147_483_647;
const HASH_FACTOR = 31;
const UNKNOWN_CARD = 7;
const WORD_SCALE = 4_294_967_296;

const listField = (values: readonly number[]): number[] => [values.length, ...values];

const flags = (names: readonly ActionName[]): number[] => ACTION_NAMES.map((name) => (names.includes(name) ? 1 : 0));

const seedFields = (view: PlayerView): number[] => [
  view.player,
  view.round,
  view.turns_taken,
  ...view.geisha_owner.map((owner) => owner + 1),
  ...listField(view.hand),
  view.secret ?? UNKNOWN_CARD,
  ...listField(view.public[0]),
  ...listField(view.public[1]),
  ...flags(view.actions_used[0]),
  ...flags(view.actions_used[1]),
  ...flags(view.actions_available),
  view.draw_pile_remaining,
  ...view.score,
];

const viewSeed = (view: PlayerView): number => {
  let hash = 0;
  for (const field of seedFields(view)) {
    hash = (hash * HASH_FACTOR + field) % HASH_MOD;
  }
  return hash;
};

const seededNoise = (view: PlayerView): (() => number) => {
  const rng = new Random(viewSeed(view));
  return () => rng.nextUint32() / WORD_SCALE;
};

export const bot: Bot = {
  name: "tanh_margin",
  version: "1",
  chooseAction: (state) => chooseWithNoise(state, seededNoise(state)),
  respondOffer: (state, offer) => chooseOffer(state, offer),
};
