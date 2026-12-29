import assert from "node:assert/strict";
import test from "node:test";

import { legalChoices } from "../engine/moves.ts";
import { Game } from "../engine/rules.ts";
import { ACTION_NAMES } from "../engine/types.ts";
import type { ActionName, GiftOffer, Offer, PlayerView, Seat } from "../engine/types.ts";
import { bot } from "./triw-normal.ts";

const unwrap = <T>(value: T | Promise<T>): T => {
  if (value instanceof Promise) {
    throw new TypeError("bot reply should be synchronous");
  }
  return value;
};

const viewWith = (cards: number[], used: ActionName[] = [], configure?: (game: Game) => void): PlayerView => {
  const game = new Game(1);
  const seat: Seat = game.waiting?.seat ?? 0;
  game.hands[seat] = [...cards];
  game.used[seat] = new Set(used);
  configure?.(game);
  return game.view(seat);
};

const offerFromGame = (game: Game): Offer => {
  const { pending } = game;
  if (pending === null) {
    throw new Error("missing pending offer");
  }
  if (pending.kind === "gift") {
    return { kind: "gift", cards: [...pending.cards] };
  }
  return {
    kind: "competition",
    groups: [[...(pending.groups[0] ?? [])], [...(pending.groups[1] ?? [])]],
  };
};

type StepListener = (kind: string) => void;

const playActionTurn = (game: Game, transcript: string[], onStep?: StepListener): void => {
  const seat: Seat = game.waiting?.seat ?? 0;
  const view = game.view(seat);
  const action = unwrap(bot.chooseAction(view));
  transcript.push(`A${seat}:${JSON.stringify(action)}`);
  onStep?.(`action:${action.action}`);
  game.applyAction(seat, action);
};

const playChoiceTurn = (game: Game, transcript: string[], onStep?: StepListener): void => {
  const seat: Seat = game.waiting?.seat ?? 0;
  const view = game.view(seat);
  const offer = offerFromGame(game);
  const choice = unwrap(bot.respondOffer(view, offer));
  const legal = legalChoices(game, seat);
  assert.ok(legal.includes(choice), `choice ${choice} is not legal`);
  transcript.push(`C${seat}:${choice}`);
  onStep?.(`choice:${offer.kind}`);
  game.applyChoice(seat, choice);
};

const playTurn = (game: Game, transcript: string[], onStep?: StepListener): void => {
  const { waiting } = game;
  if (waiting === null) {
    return;
  }
  if (waiting.kind === "action") {
    playActionTurn(game, transcript, onStep);
  } else {
    playChoiceTurn(game, transcript, onStep);
  }
};

const playWithBot = (seed: number, maxRounds: number, onStep?: StepListener): string[] => {
  const game = new Game(seed, maxRounds);
  const transcript: string[] = [];
  let steps = 0;
  while (game.winner === null && steps < 400 && game.waiting !== null) {
    playTurn(game, transcript, onStep);
    steps += 1;
  }
  assert.ok(steps > 0);
  assert.ok(game.winner !== null, "game should finish");
  return transcript;
};

await test("plays legal actions and responses across seeded rounds", () => {
  const actionKinds = new Set<string>();
  const choiceKinds = new Set<string>();
  for (let seed = 1; seed <= 5; seed += 1) {
    playWithBot(seed, 4, (step) => {
      const [kind, value] = step.split(":");
      if (kind === "action" && value !== undefined) {
        actionKinds.add(value);
      }
      if (kind === "choice" && value !== undefined) {
        choiceKinds.add(value);
      }
    });
  }
  for (const name of ACTION_NAMES) {
    assert.ok(actionKinds.has(name), `missing action kind ${name}`);
  }
  assert.ok(choiceKinds.has("gift"));
  assert.ok(choiceKinds.has("competition"));
});

await test("prioritises triple gift, matching pairs and forced competition", () => {
  const tripleView = viewWith([6, 6, 6, 1, 2, 3]);
  assert.deepStrictEqual(unwrap(bot.chooseAction(tripleView)), { action: "gift", cards: [6, 6, 6] });

  const pairsView = viewWith([1, 1, 2, 2]);
  assert.deepStrictEqual(unwrap(bot.chooseAction(pairsView)), {
    action: "competition",
    groups: [
      [1, 2],
      [1, 2],
    ],
  });

  const forcedView = viewWith([6, 6, 6, 0], ["secret", "trade_off", "gift"]);
  assert.deepStrictEqual(unwrap(bot.chooseAction(forcedView)), {
    action: "competition",
    groups: [
      [0, 6],
      [6, 6],
    ],
  });
});

await test("chooses secret by claim group and trades off by simulation", () => {
  const secretView = viewWith([0, 6], ["gift", "trade_off", "competition"]);
  assert.deepStrictEqual(unwrap(bot.chooseAction(secretView)), { action: "secret", card: 6 });

  const blockedView = viewWith([0, 6], ["gift", "trade_off", "competition"], (game) => {
    game.marks[6] = 1;
  });
  assert.deepStrictEqual(unwrap(bot.chooseAction(blockedView)), { action: "secret", card: 0 });

  const discardView = viewWith([6, 6, 0, 0], ["secret", "gift", "competition"]);
  assert.deepStrictEqual(unwrap(bot.chooseAction(discardView)), {
    action: "trade_off",
    cards: [6, 6],
  });
});

await test("answers offers by comparing relative projections", () => {
  const view = viewWith([0, 1, 2, 3]);
  assert.equal(unwrap(bot.respondOffer(view, { kind: "gift", cards: [0, 1, 6] })), 2);
  assert.equal(unwrap(bot.respondOffer(view, { kind: "gift", cards: [2, 2, 2] })), 0);
  const groupOffer: Offer = {
    kind: "competition",
    groups: [
      [0, 0],
      [6, 6],
    ],
  };
  assert.equal(unwrap(bot.respondOffer(view, groupOffer)), 1);
  const sameOffer: Offer = {
    kind: "competition",
    groups: [
      [1, 0],
      [0, 1],
    ],
  };
  assert.equal(unwrap(bot.respondOffer(view, sameOffer)), 0);
});

await test("same seeded game produces identical transcript and repeated calls agree", () => {
  const first = playWithBot(9, 3);
  const second = playWithBot(9, 3);
  assert.deepStrictEqual(first, second);

  const view = viewWith([6, 6, 6, 1, 2, 3]);
  assert.deepStrictEqual(unwrap(bot.chooseAction(view)), unwrap(bot.chooseAction(view)));
  const offer: GiftOffer = { kind: "gift", cards: [0, 1, 6] };
  assert.equal(unwrap(bot.respondOffer(view, offer)), unwrap(bot.respondOffer(view, offer)));
});
