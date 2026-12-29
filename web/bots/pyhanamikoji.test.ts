import assert from "node:assert/strict";
import test from "node:test";

import { Game } from "../engine/rules.ts";
import type { Action, Offer } from "../engine/types.ts";
import { bot, chooseAction, respondOffer } from "./pyhanamikoji.ts";

const offerFrom = (game: Game): Offer => {
  const { pending } = game;
  if (pending === null) {
    throw new Error("game has no pending offer");
  }
  if (pending.kind === "gift") {
    return { kind: "gift", cards: [...pending.cards] };
  }
  return { kind: "competition", groups: [[...pending.groups[0]], [...pending.groups[1]]] };
};

const cardCounts = (cards: readonly number[]): number[] => {
  const counts = Array.from({ length: 7 }, () => 0);
  for (const card of cards) {
    counts[card] = (counts[card] ?? 0) + 1;
  }
  return counts;
};

const cardsOf = (action: Action): number[] => {
  if (action.action === "secret") {
    return [action.card];
  }
  if (action.action === "competition") {
    return [...action.groups[0], ...action.groups[1]];
  }
  return action.cards;
};

const assertHandSubset = (action: Action, hand: number[]): void => {
  const held = cardCounts(hand);
  const used = cardCounts(cardsOf(action));
  for (const [card, count] of used.entries()) {
    assert.ok(count <= (held[card] ?? 0), `card ${card} used ${count} times`);
  }
};

const playGameWithBot = (game: Game, limit: number): number => {
  let steps = 0;
  while (game.winner === null && steps < limit) {
    const { waiting } = game;
    assert.notEqual(waiting, null);
    if (waiting === null) {
      break;
    }
    const view = game.view(waiting.seat);
    if (waiting.kind === "action") {
      const action = chooseAction(view);
      assertHandSubset(action, view.hand);
      game.applyAction(waiting.seat, action);
    } else {
      game.applyChoice(waiting.seat, respondOffer(view, offerFrom(game)));
    }
    steps += 1;
  }
  return steps;
};

const ascending = (left: number, right: number): number => left - right;

await test("the bot only submits legal moves and choices over full games for both seats", () => {
  for (let seed = 1; seed <= 6; seed += 1) {
    const game = new Game(seed);
    const steps = playGameWithBot(game, 3000);
    assert.notEqual(game.winner, null);
    assert.ok(steps > 0);
  }
});

await test("action kinds are uniform over every available kind and use cards from the hand", () => {
  const kinds = new Set<string>();
  for (let seed = 1; seed <= 120; seed += 1) {
    const view = new Game(seed).view(0);
    const action = chooseAction(view);
    assert.ok(view.actions_available.includes(action.action));
    assertHandSubset(action, view.hand);
    if (action.action === "competition") {
      assert.equal(action.groups[0].length, 2);
      assert.equal(action.groups[1].length, 2);
    }
    kinds.add(action.action);
  }
  assert.deepStrictEqual([...kinds].toSorted(), ["competition", "gift", "secret", "trade_off"]);
});

await test("offer responses cover every legal index for gifts and competitions", () => {
  const giftChoices = new Set<number>();
  const competitionChoices = new Set<number>();
  for (let seed = 1; seed <= 60; seed += 1) {
    const view = new Game(seed).view(0);
    giftChoices.add(respondOffer(view, { kind: "gift", cards: [0, 1, 2] }));
    competitionChoices.add(
      respondOffer(view, {
        kind: "competition",
        groups: [
          [0, 1],
          [2, 3],
        ],
      })
    );
  }
  assert.deepStrictEqual([...giftChoices].toSorted(ascending), [0, 1, 2]);
  assert.deepStrictEqual([...competitionChoices].toSorted(ascending), [0, 1]);
});

await test("decisions are reproducible from the view and offer without shared state", () => {
  const left = new Game(11);
  const right = new Game(11);
  assert.deepStrictEqual(chooseAction(left.view(0)), chooseAction(left.view(0)));
  assert.deepStrictEqual(chooseAction(left.view(0)), chooseAction(right.view(0)));

  const offer: Offer = {
    kind: "competition",
    groups: [
      [0, 2],
      [1, 2],
    ],
  };
  assert.equal(respondOffer(left.view(1), offer), respondOffer(left.view(1), offer));

  const seen = new Set<string>();
  for (let seed = 11; seed <= 30; seed += 1) {
    seen.add(JSON.stringify(chooseAction(new Game(seed).view(0))));
  }
  assert.ok(seen.size > 1);
});

await test("the exported bot wires the same decision functions", async () => {
  const view = new Game(5).view(0);
  assert.deepStrictEqual(await bot.chooseAction(view), chooseAction(view));
  const offer: Offer = { kind: "gift", cards: [1, 2, 3] };
  assert.equal(await bot.respondOffer(view, offer), respondOffer(view, offer));
});
