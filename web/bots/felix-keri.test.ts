import assert from "node:assert/strict";
import test from "node:test";

import { legalActions, legalChoices } from "../engine/moves.ts";
import { Game } from "../engine/rules.ts";
import type { Action, Offer, PlayerView } from "../engine/types.ts";
import { bot, createFelixKeriBot } from "./felix-keri.ts";

const sorted = (cards: readonly number[]): number[] => [...cards].toSorted((a, b) => a - b);

const actionKey = (action: Action): string => {
  if (action.action === "secret") {
    return `secret:${action.card}`;
  }
  if (action.action === "competition") {
    const groups = [sorted(action.groups[0]).join(","), sorted(action.groups[1]).join(",")];
    return `competition:${groups.toSorted().join("|")}`;
  }
  return `${action.action}:${sorted(action.cards).join(",")}`;
};

const pendingOffer = (game: Game): Offer => {
  const { pending } = game;
  if (pending === null) {
    throw new Error("choice without pending offer");
  }
  if (pending.kind === "gift") {
    return { kind: "gift", cards: [...pending.cards] };
  }
  return { kind: "competition", groups: [[...pending.groups[0]], [...pending.groups[1]]] };
};

const playStep = (game: Game, smarterReact: boolean): boolean => {
  const { waiting } = game;
  if (!waiting) {
    return false;
  }
  const player = createFelixKeriBot(smarterReact);
  const view = game.view(waiting.seat);
  if (waiting.kind === "action") {
    const action = player.chooseAction(view);
    const legal = legalActions(game, waiting.seat).map(actionKey);
    assert.ok(legal.includes(actionKey(action)), `illegal action ${JSON.stringify(action)}`);
    game.applyAction(waiting.seat, action);
    return true;
  }
  const choice = player.respondOffer(view, pendingOffer(game));
  assert.ok(legalChoices(game, waiting.seat).includes(choice));
  game.applyChoice(waiting.seat, choice);
  return true;
};

const playGame = (seed: number, smarterReact: boolean): number => {
  const game = new Game(seed, 20);
  let steps = 0;
  while (game.winner === null && steps < 400 && playStep(game, smarterReact)) {
    steps += 1;
  }
  return steps;
};

const viewWith = (overrides: Partial<PlayerView>): PlayerView => {
  const game = new Game(1);
  return { ...game.view(game.waiting?.seat ?? 0), ...overrides };
};

const baseView = (): PlayerView => viewWith({});

const offerChoicesForSeeds = (offer: Offer): Set<number> => {
  const runtimeBot = createFelixKeriBot(false);
  const views = Array.from({ length: 30 }, (_, index) => new Game(index + 1).view(0));
  return new Set(views.map((view) => runtimeBot.respondOffer(view, offer)));
};

await test("bot plays only legal actions and responses over full games", () => {
  for (let seed = 1; seed <= 12; seed += 1) {
    const steps = playGame(seed, seed % 2 === 0);
    assert.ok(steps > 0);
  }
});

await test("secret and trade_off use fixed priorities and deterministic picks", () => {
  const hand = [0, 2, 4, 5, 6];
  const secretView = viewWith({ hand, actions_available: ["secret", "trade_off", "gift", "competition"] });
  assert.deepStrictEqual(bot.chooseAction(secretView), { action: "secret", card: 6 });

  const tradeView = viewWith({ hand, actions_available: ["trade_off", "gift", "competition"] });
  assert.deepStrictEqual(bot.chooseAction(tradeView), { action: "trade_off", cards: [0, 2] });
});

await test("gift and competition sample unique hand slots with the right sizes", () => {
  const hand = [0, 1, 2, 3, 4, 5];
  const giftView = viewWith({ hand, actions_available: ["gift", "competition"] });
  const gift = bot.chooseAction(giftView);
  assert.equal(gift.action, "gift");
  assert.equal(gift.cards.length, 3);
  assert.equal(new Set(gift.cards).size, 3);
  for (const card of gift.cards) {
    assert.ok(hand.includes(card));
  }

  const compView = viewWith({ hand, actions_available: ["competition"] });
  const comp = bot.chooseAction(compView);
  assert.equal(comp.action, "competition");
  const played = [...comp.groups[0], ...comp.groups[1]];
  assert.equal(played.length, 4);
  assert.equal(new Set(played).size, 4);
});

await test("offer responses pick the highest gift card only when smarterReact is on", () => {
  const view = baseView();
  const offer: Offer = { kind: "gift", cards: [1, 4, 2] };
  assert.equal(createFelixKeriBot(true).respondOffer(view, offer), 1);
  assert.equal(createFelixKeriBot(true).respondOffer(view, { kind: "gift", cards: [3, 3, 3] }), 0);

  const choices = offerChoicesForSeeds(offer);
  assert.ok(choices.size > 1);
  for (const choice of choices) {
    assert.ok(choice >= 0 && choice < offer.cards.length);
  }
});

await test("both variants answer competition offers with a valid group", () => {
  const view = baseView();
  const competition: Offer = {
    kind: "competition",
    groups: [
      [0, 1],
      [2, 6],
    ],
  };
  for (const smarterReact of [false, true]) {
    const choice = createFelixKeriBot(smarterReact).respondOffer(view, competition);
    assert.ok(choice === 0 || choice === 1);
  }
  assert.equal(createFelixKeriBot(true).name, "felix_smarter_keri");
  assert.equal(bot.name, "felix_keri");
});

await test("same position yields the same decision", () => {
  const view = viewWith({ hand: [0, 1, 2, 3, 4, 5], actions_available: ["gift"] });
  const left = createFelixKeriBot(true);
  const right = createFelixKeriBot(true);
  assert.deepStrictEqual(left.chooseAction(view), right.chooseAction(view));
  const offer: Offer = { kind: "gift", cards: [0, 5, 3] };
  assert.equal(left.respondOffer(view, offer), right.respondOffer(view, offer));
});
