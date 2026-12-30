import assert from "node:assert/strict";
import test from "node:test";

import { Random } from "../engine/rng.ts";
import { Game } from "../engine/rules.ts";
import type { Offer } from "../engine/types.ts";
import { chooseCoopAction, offerSplits, touchesNeutral } from "./coop-policy.ts";
import { createCoopBot } from "./coop.ts";

const offerFor = (game: Game): Offer => {
  const { pending } = game;
  if (pending?.kind === "gift") {
    return { kind: "gift", cards: [...pending.cards] };
  }
  return { kind: "competition", groups: [[...(pending?.groups[0] ?? [])], [...(pending?.groups[1] ?? [])]] };
};

const sync = <T>(value: T | Promise<T>): T => {
  if (value instanceof Promise) {
    throw new TypeError("bot must answer synchronously");
  }
  return value;
};

const playSelf = (seed: number, maxRounds: number): Game => {
  const game = new Game(seed, maxRounds);
  const bots = [createCoopBot({ worlds: 2, seed: 1 }), createCoopBot({ worlds: 2, seed: 2 })];
  while (game.winner === null && game.waiting !== null) {
    const { kind, seat } = game.waiting;
    const bot = bots[seat];
    assert.ok(bot);
    if (kind === "action") {
      game.applyAction(seat, sync(bot.chooseAction(game.view(seat))));
    } else {
      game.applyChoice(seat, sync(bot.respondOffer(game.view(seat), offerFor(game))));
    }
  }
  return game;
};

await test("self-play only makes legal moves and ends with a winner", () => {
  const game = playSelf(3, 8);
  assert.notEqual(game.winner, null);
});

await test("a gift splits into one card for the chooser and two for the giver", () => {
  const splits = offerSplits({ kind: "gift", cards: [1, 2, 3] });
  assert.equal(splits.length, 3);
  for (const split of splits) {
    assert.equal(split.chooser.length, 1);
    assert.deepEqual(
      [...split.chooser, ...split.giver].toSorted((a, b) => a - b),
      [1, 2, 3]
    );
  }
});

await test("a competition lets the chooser take either group", () => {
  const splits = offerSplits({
    kind: "competition",
    groups: [
      [1, 2],
      [3, 4],
    ],
  });
  assert.deepEqual(
    splits.map((split) => split.chooser),
    [
      [1, 2],
      [3, 4],
    ]
  );
});

await test("neutral geisha cards are never played and trade_off waits for the last turn", () => {
  const rng = new Random(9);
  for (let seed = 0; seed < 40; seed += 1) {
    const game = new Game(seed);
    const seat = game.waiting?.seat ?? 0;
    const action = chooseCoopAction(game.view(seat), rng);
    assert.notEqual(action.action, "trade_off");
    assert.ok(!touchesNeutral(action));
  }
});
