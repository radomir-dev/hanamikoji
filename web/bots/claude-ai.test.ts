import assert from "node:assert/strict";
import test from "node:test";
import { isDeepStrictEqual } from "node:util";

import { actionsFromHand, legalChoices } from "../engine/moves.ts";
import { Random } from "../engine/rng.ts";
import { Game } from "../engine/rules.ts";
import { ACTION_NAMES, GEISHA_VALUES } from "../engine/types.ts";
import type { Offer, PlayerView } from "../engine/types.ts";
import { chooseOffer, chooseWithNoise } from "./claude-ai-choices.ts";
import { bot } from "./claude-ai.ts";

const pick = <T>(items: readonly T[], rng: Random): T => {
  const item = items[rng.randrange(items.length)];
  if (item === undefined) {
    throw new Error("cannot pick from empty list");
  }
  return item;
};

const offerOf = (game: Game): Offer => {
  const { pending } = game;
  if (pending === null) {
    throw new Error("expected a pending offer");
  }
  if (pending.kind === "gift") {
    return { kind: "gift", cards: [...pending.cards] };
  }
  return { kind: "competition", groups: [[...pending.groups[0]], [...pending.groups[1]]] };
};

const advanceWithRandom = async (game: Game, rng: Random): Promise<void> => {
  const { waiting } = game;
  if (!waiting) {
    return;
  }
  const view = game.view(waiting.seat);
  if (waiting.kind === "action") {
    const legal = actionsFromHand(view.hand, view.actions_available);
    const chosen = await bot.chooseAction(view);
    assert.ok(legal.some((action) => isDeepStrictEqual(action, chosen)));
    game.applyAction(waiting.seat, pick(legal, rng));
    return;
  }
  const choice = await bot.respondOffer(view, offerOf(game));
  assert.ok(legalChoices(game, waiting.seat).includes(choice));
  game.applyChoice(waiting.seat, pick(legalChoices(game, waiting.seat), rng));
};

const playRandomGame = async (seed: number): Promise<number> => {
  const game = new Game(seed, 2);
  const rng = new Random(seed + 100);
  let steps = 0;
  const runStep = async (): Promise<void> => {
    if (game.winner !== null || steps >= 400) {
      return;
    }
    await advanceWithRandom(game, rng);
    steps += 1;
    await runStep();
  };
  await runStep();
  assert.notEqual(game.winner, null);
  return steps;
};

await test("bot returns legal actions and choices across random play", async () => {
  const counts = await Promise.all([1, 2, 3, 4].map(async (seed) => await playRandomGame(seed)));
  assert.ok(counts.every((steps) => steps > 0));
});

const emptyRow = (): number[] => Array.from({ length: 7 }, () => 0);

const makeView = (overrides: Partial<PlayerView>): PlayerView => ({
  player: 0,
  round: 1,
  turns_taken: 0,
  first_player: 0,
  active_player: 0,
  geisha_values: [...GEISHA_VALUES],
  geisha_owner: Array.from({ length: 7 }, () => -1),
  score: [0, 0],
  hand: [],
  drawn_card: null,
  secret: null,
  discards: [],
  public: [emptyRow(), emptyRow()],
  actions_used: [[], []],
  actions_available: [...ACTION_NAMES],
  draw_pile_remaining: 10,
  unseen_counts: [...GEISHA_VALUES],
  round_history: [],
  ...overrides,
});

await test("secret choice prefers the stronger card and zero noise breaks ties by order", () => {
  const strong = makeView({ hand: [0, 6], actions_available: ["secret"] });
  assert.deepStrictEqual(
    chooseWithNoise(strong, () => 0),
    { action: "secret", card: 6 }
  );

  const tied = makeView({ hand: [0, 1], actions_available: ["secret"] });
  assert.deepStrictEqual(
    chooseWithNoise(tied, () => 0),
    { action: "secret", card: 0 }
  );
});

await test("action scores get one noise draw each and jitter can break a tie", () => {
  const tied = makeView({ hand: [0, 1], actions_available: ["secret"] });
  let calls = 0;
  const picked = chooseWithNoise(tied, () => {
    calls += 1;
    return calls === 2 ? 0.1 : 0;
  });
  assert.equal(calls, 2);
  assert.deepStrictEqual(picked, { action: "secret", card: 1 });
});

const gift = (cards: number[]): Offer => ({ kind: "gift", cards });

const competition = (groups: [number[], number[]]): Offer => ({ kind: "competition", groups });

const groupsHigh: [number[], number[]] = [
  [6, 6],
  [0, 1],
];
const groupsSame: [number[], number[]] = [
  [0, 1],
  [0, 1],
];
const groupsLow: [number[], number[]] = [
  [0, 1],
  [6, 6],
];

await test("offer responses pick the best gift card with first-index ties and pick the better group", () => {
  const view = makeView({});
  assert.equal(chooseOffer(view, gift([0, 6])), 1);
  assert.equal(chooseOffer(view, gift([6, 6])), 0);
  assert.equal(chooseOffer(view, competition(groupsHigh)), 0);
  assert.equal(chooseOffer(view, competition(groupsSame)), 0);
  assert.equal(chooseOffer(view, competition(groupsLow)), 1);
});

await test("bot is deterministic on a game view", async () => {
  const game = new Game(11, 2);
  const seat = game.waiting?.seat ?? 0;
  const view = game.view(seat);
  const copy: PlayerView = { ...view, hand: [...view.hand], public: [[...view.public[0]], [...view.public[1]]] };
  assert.deepStrictEqual(await bot.chooseAction(view), await bot.chooseAction(copy));
});

await test("bot is deterministic on a custom position", async () => {
  const noisy = makeView({
    hand: [0, 1, 2],
    actions_available: ["secret", "trade_off"],
    public: [[0, 0, 0, 0, 0, 0, 1], emptyRow()],
  });
  assert.deepStrictEqual(await bot.chooseAction(noisy), await bot.chooseAction({ ...noisy }));
});
