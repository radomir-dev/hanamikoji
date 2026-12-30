import assert from "node:assert/strict";
import test from "node:test";

import { legalActions, legalChoices } from "../engine/moves.ts";
import { Game } from "../engine/rules.ts";
import type { Action, ActionName, Offer, PlayerView, Seat, Waiting } from "../engine/types.ts";
import { createRandomBot } from "./random.ts";
import type { Bot } from "./types.ts";

const offerFor = (game: Game): Offer => {
  const { pending } = game;
  if (pending?.kind === "gift") {
    return { kind: "gift", cards: [...pending.cards] };
  }
  return {
    kind: "competition",
    groups: [[...(pending?.groups[0] ?? [])], [...(pending?.groups[1] ?? [])]],
  };
};

const actionKey = (action: Action): string => {
  if (action.action === "secret") {
    return `s${action.card}`;
  }
  if (action.action === "competition") {
    const left = [...action.groups[0]].toSorted((a, b) => a - b).join(",");
    const right = [...action.groups[1]].toSorted((a, b) => a - b).join(",");
    return left <= right ? `c${left}|${right}` : `c${right}|${left}`;
  }
  return `${action.action}:${[...action.cards].toSorted((a, b) => a - b).join(",")}`;
};

const syncChoice = <T>(value: T | Promise<T>): T => {
  if (value instanceof Promise) {
    throw new TypeError("bot must answer synchronously");
  }
  return value;
};

const playWithBot = (player: Bot, seed: number, moveLog: unknown[] = []): void => {
  const game = new Game(seed);
  for (let steps = 0; steps < 600 && game.winner === null && game.waiting !== null; steps += 1) {
    const { waiting } = game;
    const view = game.view(waiting.seat);
    if (waiting.kind === "action") {
      const action = syncChoice(player.chooseAction(view));
      moveLog.push(action);
      game.applyAction(waiting.seat, action);
      continue;
    }
    const choice = syncChoice(player.respondOffer(view, offerFor(game)));
    moveLog.push(choice);
    game.applyChoice(waiting.seat, choice);
  }
};

const baseView = new Game(1).view(0);

const viewFor = (hand: number[], available: ActionName[]): PlayerView => ({
  ...baseView,
  hand,
  actions_available: available,
});

const isSubset = (cards: readonly number[], hand: readonly number[]): boolean => {
  const remaining = [...hand];
  for (const card of cards) {
    const index = remaining.indexOf(card);
    if (index === -1) {
      return false;
    }
    remaining.splice(index, 1);
  }
  return true;
};

const assertLegalAction = (game: Game, player: Bot, seat: Seat): void => {
  const legal = new Set(legalActions(game, seat).map(actionKey));
  const action = syncChoice(player.chooseAction(game.view(seat)));
  assert.ok(legal.has(actionKey(action)), `illegal action ${actionKey(action)}`);
  game.applyAction(seat, action);
};

const assertLegalChoice = (game: Game, player: Bot, seat: Seat): void => {
  const choices = legalChoices(game, seat);
  const choice = syncChoice(player.respondOffer(game.view(seat), offerFor(game)));
  assert.ok(choices.includes(choice), `illegal choice ${String(choice)}`);
  game.applyChoice(seat, choice);
};

await test("bot keeps every action and response legal across random engine games", () => {
  const player = createRandomBot(7);
  const counts = { actions: 0, choices: 0 };
  for (let seed = 1; seed <= 6; seed += 1) {
    const game = new Game(seed);
    for (let steps = 0; steps < 600 && game.winner === null && game.waiting !== null; steps += 1) {
      const waiting: Waiting = game.waiting;
      if (waiting.kind === "action") {
        assertLegalAction(game, player, waiting.seat);
        counts.actions += 1;
        continue;
      }
      assertLegalChoice(game, player, waiting.seat);
      counts.choices += 1;
    }
    assert.ok(game.winner !== null);
  }
  assert.ok(counts.actions > 0);
  assert.ok(counts.choices > 0);
});

await test("bot only uses the offered action type and samples cards from its hand", () => {
  const player = createRandomBot(3);
  const hand = [0, 1, 2, 3, 4, 5, 6];
  const kinds: ActionName[] = ["secret", "trade_off", "gift", "competition"];
  for (const kind of kinds) {
    const view = viewFor(hand, [kind]);
    for (let trial = 0; trial < 20; trial += 1) {
      const action = syncChoice(player.chooseAction(view));
      assert.equal(action.action, kind);
      if (action.action === "secret") {
        assert.ok(hand.includes(action.card));
      } else if (action.action === "competition") {
        const flat = [...action.groups[0], ...action.groups[1]];
        assert.equal(flat.length, 4);
        assert.ok(isSubset(flat, hand));
      } else {
        assert.ok(isSubset(action.cards, hand));
      }
    }
  }
});

const collectChoices = (
  player: Bot,
  view: PlayerView
): { secrets: Set<number>; giftIndices: Set<number>; competitionGroups: Set<number> } => {
  const secrets = new Set<number>();
  const giftIndices = new Set<number>();
  const competitionGroups = new Set<number>();
  for (let trial = 0; trial < 100; trial += 1) {
    const secret = syncChoice(player.chooseAction(view));
    if (secret.action === "secret") {
      secrets.add(secret.card);
    }
    giftIndices.add(syncChoice(player.respondOffer(view, { kind: "gift", cards: [0, 1, 2] })));
    const offer: Offer = {
      kind: "competition",
      groups: [
        [0, 1],
        [2, 3],
      ],
    };
    competitionGroups.add(syncChoice(player.respondOffer(view, offer)));
  }
  return { secrets, giftIndices, competitionGroups };
};

await test("uniform sampling reaches every card and offer index", () => {
  const player = createRandomBot(5);
  const hand = [0, 1, 2, 3, 4];
  const view = viewFor(hand, ["secret"]);
  const { secrets, giftIndices, competitionGroups } = collectChoices(player, view);
  assert.deepStrictEqual(
    [...secrets].toSorted((a, b) => a - b),
    hand
  );
  assert.deepStrictEqual(
    [...giftIndices].toSorted((a, b) => a - b),
    [0, 1, 2]
  );
  assert.deepStrictEqual(
    [...competitionGroups].toSorted((a, b) => a - b),
    [0, 1]
  );
});

await test("same seed replays identical games and different seeds diverge", () => {
  const firstLog: unknown[] = [];
  const secondLog: unknown[] = [];
  playWithBot(createRandomBot(11), 4, firstLog);
  playWithBot(createRandomBot(11), 4, secondLog);
  assert.ok(firstLog.length > 0);
  assert.deepStrictEqual(firstLog, secondLog);

  const thirdLog: unknown[] = [];
  playWithBot(createRandomBot(12), 4, thirdLog);
  assert.notDeepStrictEqual(thirdLog, firstLog);
});

await test("bot refuses to act without available actions", () => {
  const player = createRandomBot(1);
  assert.throws(() => {
    void player.chooseAction(viewFor([0, 1, 2], []));
  }, /no legal action/u);
});
