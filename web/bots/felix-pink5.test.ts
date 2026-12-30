import assert from "node:assert/strict";
import test from "node:test";

import { legalActions, legalChoices } from "../engine/moves.ts";
import { Random } from "../engine/rng.ts";
import { Game } from "../engine/rules.ts";
import { GEISHA_VALUES } from "../engine/types.ts";
import type { Action, Offer, PlayerView, Seat } from "../engine/types.ts";
import { bot } from "./felix-pink5.ts";

const emptyRow = (): number[] => Array.from({ length: GEISHA_VALUES.length }, () => 0);

const makeView = (overrides: Partial<PlayerView> = {}): PlayerView => ({
  player: 0,
  round: 1,
  turns_taken: 0,
  first_player: 0,
  active_player: 0,
  geisha_values: [...GEISHA_VALUES],
  geisha_owner: GEISHA_VALUES.map(() => -1),
  score: [0, 0],
  hand: [0, 1, 2],
  drawn_card: null,
  secret: null,
  discards: [],
  public: [emptyRow(), emptyRow()],
  actions_used: [[], []],
  actions_available: ["secret", "trade_off", "gift", "competition"],
  draw_pile_remaining: 12,
  unseen_counts: emptyRow(),
  round_history: [],
  ...overrides,
});

const actionKey = (action: Action): string => {
  if (action.action === "secret") {
    return `s${action.card}`;
  }
  if (action.action === "competition") {
    const [left, right] = action.groups;
    return `c${left.join(",")}|${right.join(",")}`;
  }
  return `${action.action[0] ?? ""}${action.cards.join(",")}`;
};

const chooseAction = (view: PlayerView): Action => {
  const result = bot.chooseAction(view);
  if (result instanceof Promise) {
    throw new TypeError("bot action must be synchronous");
  }
  return result;
};

const chooseResponse = (view: PlayerView, offer: Offer): number => {
  const result = bot.respondOffer(view, offer);
  if (result instanceof Promise) {
    throw new TypeError("bot response must be synchronous");
  }
  return result;
};

const pendingOffer = (game: Game): Offer => {
  const { pending } = game;
  if (pending?.kind === "gift") {
    return { kind: "gift", cards: [...pending.cards] };
  }
  return {
    kind: "competition",
    groups: [[...(pending?.groups[0] ?? [])], [...(pending?.groups[1] ?? [])]],
  };
};

const randomFrom = <T>(items: readonly T[], rng: Random): T => {
  const picked = items[rng.randrange(items.length)];
  if (picked === undefined) {
    throw new Error("empty option list");
  }
  return picked;
};

const checkAction = (game: Game, seat: Seat): void => {
  const legal = new Set(legalActions(game, seat).map(actionKey));
  const chosen = chooseAction(game.view(seat));
  assert.ok(legal.has(actionKey(chosen)), `illegal action ${actionKey(chosen)}`);
};

const checkChoice = (game: Game, seat: Seat): void => {
  const choices = legalChoices(game, seat);
  const chosen = chooseResponse(game.view(seat), pendingOffer(game));
  assert.ok(choices.includes(chosen), `illegal choice ${String(chosen)}`);
};

const randomStep = (game: Game, rng: Random, counters: { actions: number; choices: number }): void => {
  const { waiting } = game;
  if (!waiting) {
    return;
  }
  if (waiting.kind === "action") {
    checkAction(game, waiting.seat);
    game.applyAction(waiting.seat, randomFrom(legalActions(game, waiting.seat), rng));
    counters.actions += 1;
    return;
  }
  checkChoice(game, waiting.seat);
  game.applyChoice(waiting.seat, randomFrom(legalChoices(game, waiting.seat), rng));
  counters.choices += 1;
};

await test("bot actions and responses stay legal across random engine games", () => {
  const counters = { actions: 0, choices: 0 };
  for (let seed = 1; seed <= 6; seed += 1) {
    const game = new Game(seed);
    const rng = new Random(seed + 50);
    let steps = 0;
    while (game.winner === null && steps < 600) {
      randomStep(game, rng, counters);
      steps += 1;
    }
    assert.ok(game.winner !== null);
  }
  assert.ok(counters.actions > 0);
  assert.ok(counters.choices > 0);
});

const botStep = (game: Game, moves: string[]): void => {
  const { waiting } = game;
  if (!waiting) {
    return;
  }
  const view = game.view(waiting.seat);
  if (waiting.kind === "action") {
    const action = chooseAction(view);
    moves.push(`a:${waiting.seat}:${actionKey(action)}`);
    game.applyAction(waiting.seat, action);
    return;
  }
  const choice = chooseResponse(view, pendingOffer(game));
  moves.push(`c:${waiting.seat}:${String(choice)}`);
  game.applyChoice(waiting.seat, choice);
};

const playBotGame = (seed: number): string[] => {
  const game = new Game(seed);
  const moves: string[] = [];
  let steps = 0;
  while (game.winner === null && game.waiting !== null && steps < 600) {
    botStep(game, moves);
    steps += 1;
  }
  return moves;
};

await test("bot-only games finish and replay deterministically for the same seed", () => {
  const first = playBotGame(11);
  const second = playBotGame(11);
  assert.ok(first.length > 0);
  assert.deepStrictEqual(first, second);
});

await test("secret with a pink card is preferred over every other action", () => {
  assert.deepStrictEqual(chooseAction(makeView({ hand: [0, 3, 6] })), { action: "secret", card: 6 });
  assert.deepStrictEqual(chooseAction(makeView({ hand: [6, 6, 6] })), { action: "secret", card: 6 });
});

await test("earlier action kinds and lower cards win ties", () => {
  assert.deepStrictEqual(chooseAction(makeView({ hand: [1, 2], actions_available: ["trade_off", "secret"] })), {
    action: "secret",
    card: 1,
  });
  assert.deepStrictEqual(chooseAction(makeView({ hand: [1, 2, 3, 4], actions_available: ["gift", "competition"] })), {
    action: "gift",
    cards: [1, 2, 3],
  });
});

await test("gift keeps pink cards out of the offer and competition splits them evenly", () => {
  const gift = chooseAction(makeView({ hand: [0, 1, 2, 6], actions_available: ["gift"] }));
  assert.deepStrictEqual(gift, { action: "gift", cards: [0, 1, 2] });

  const split = chooseAction(makeView({ hand: [0, 0, 6, 6], actions_available: ["competition"] }));
  assert.equal(split.action, "competition");
  if (split.action === "competition") {
    const [left, right] = split.groups;
    assert.equal(left.filter((card) => card === 6).length, 1);
    assert.equal(right.filter((card) => card === 6).length, 1);
  }
});

await test("offer responses avoid pink cards and break ties by lowest index", () => {
  const view = makeView();
  assert.equal(chooseResponse(view, { kind: "gift", cards: [6, 6, 2] }), 2);
  assert.equal(chooseResponse(view, { kind: "gift", cards: [1, 2, 3] }), 0);
  assert.equal(chooseResponse(view, { kind: "gift", cards: [6, 6, 6] }), 0);

  assert.equal(
    chooseResponse(view, {
      kind: "competition",
      groups: [
        [6, 1],
        [2, 3],
      ],
    }),
    1
  );
  assert.equal(
    chooseResponse(view, {
      kind: "competition",
      groups: [
        [6, 1],
        [6, 2],
      ],
    }),
    0
  );
});
