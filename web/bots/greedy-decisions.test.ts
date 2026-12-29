import assert from "node:assert/strict";
import test from "node:test";

import { Game } from "../engine/rules.ts";
import type { Action, Offer, PlayerView } from "../engine/types.ts";
import { bot } from "./greedy.ts";

const makeView = (overrides: Partial<PlayerView> = {}): PlayerView => ({
  ...new Game(1).view(0),
  ...overrides,
});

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

await test("secret selects the highest value card for the remaining hand", () => {
  const view = makeView({ hand: [0, 2, 4], actions_available: ["secret"] });
  assert.deepStrictEqual(chooseAction(view), { action: "secret", card: 4 });
});

await test("secret accounts for the drafted card and keep values", () => {
  const view = makeView({
    hand: [0, 1, 2, 4],
    public: [
      [1, 1, 0, 0, 0, 0, 1],
      [0, 1, 0, 0, 0, 1, 0],
    ],
    geisha_owner: [-1, 1, 1, 1, -1, -1, 1],
    secret: 5,
    actions_available: ["secret"],
  });
  assert.deepStrictEqual(chooseAction(view), { action: "secret", card: 1 });
});

await test("gift keeps cards by greedy opponent evaluation and hand value", () => {
  const view = makeView({
    hand: [0, 1, 2, 3, 4],
    public: [
      [0, 0, 0, 0, 0, 0, 1],
      [0, 0, 0, 0, 0, 1, 0],
    ],
    actions_available: ["gift"],
  });
  assert.deepStrictEqual(chooseAction(view), { action: "gift", cards: [0, 1, 2] });
});

await test("gift avoids handing the opponent contested geishas", () => {
  const view = makeView({
    hand: [1, 2, 3, 4, 6],
    public: [
      [0, 0, 2, 1, 0, 1, 0],
      [1, 2, 0, 0, 0, 0, 0],
    ],
    geisha_owner: [-1, -1, -1, -1, -1, 1, -1],
    secret: 3,
    actions_available: ["gift"],
  });
  assert.deepStrictEqual(chooseAction(view), { action: "gift", cards: [1, 3, 4] });
});

await test("competition splits cards by opponent evaluation and keep values", () => {
  const view = makeView({ hand: [0, 1, 2, 6], actions_available: ["competition"] });
  assert.deepStrictEqual(chooseAction(view), {
    action: "competition",
    groups: [
      [0, 1],
      [2, 6],
    ],
  });
});

await test("competition reacts to existing public cards", () => {
  const view = makeView({
    hand: [0, 1, 2, 3, 4],
    public: [
      [0, 0, 1, 0, 0, 0, 0],
      [0, 0, 0, 1, 0, 0, 0],
    ],
    actions_available: ["competition"],
  });
  assert.deepStrictEqual(chooseAction(view), {
    action: "competition",
    groups: [
      [0, 2],
      [3, 4],
    ],
  });
});

await test("duplicate cards keep the earliest candidate for gift and trade off", () => {
  const gift = makeView({ hand: [2, 2, 2, 2], actions_available: ["gift"] });
  assert.deepStrictEqual(chooseAction(gift), { action: "gift", cards: [2, 2, 2] });
  const trade = makeView({ hand: [2, 2, 2, 5], actions_available: ["trade_off"] });
  assert.deepStrictEqual(chooseAction(trade), { action: "trade_off", cards: [2, 2] });
});

await test("action kinds are searched in the order the view lists them", () => {
  const view = makeView({
    hand: [1, 2, 3, 4],
    public: [
      [0, 1, 0, 0, 0, 0, 0],
      [0, 0, 1, 0, 0, 0, 0],
    ],
    secret: 6,
  });
  assert.deepStrictEqual(chooseAction(view), { action: "gift", cards: [2, 3, 4] });
});

await test("gift response includes the chooser's secret in the evaluation", () => {
  const view = makeView({
    public: [
      [1, 0, 0, 0, 1, 0, 0],
      [1, 0, 0, 0, 0, 0, 0],
    ],
    secret: 0,
  });
  assert.equal(chooseResponse(view, { kind: "gift", cards: [0, 3, 3] }), 1);
});

await test("competition response includes the chooser's secret in the evaluation", () => {
  const view = makeView({
    public: [
      [1, 0, 0, 0, 0, 0, 0],
      [0, 0, 1, 0, 0, 0, 0],
    ],
    secret: 5,
  });
  const offer: Offer = {
    kind: "competition",
    groups: [
      [0, 4],
      [5, 0],
    ],
  };
  assert.equal(chooseResponse(view, offer), 0);
});

await test("offer responses break ties by the lowest index", () => {
  const gift: Offer = { kind: "gift", cards: [3, 3, 3] };
  assert.equal(chooseResponse(makeView(), gift), 0);
  const competition: Offer = {
    kind: "competition",
    groups: [
      [1, 2],
      [1, 2],
    ],
  };
  assert.equal(chooseResponse(makeView(), competition), 0);
});
