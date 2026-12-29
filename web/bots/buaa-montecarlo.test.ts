import assert from "node:assert/strict";
import test from "node:test";

import { actionsFromHand, legalChoices } from "../engine/moves.ts";
import { Random } from "../engine/rng.ts";
import { Game } from "../engine/rules.ts";
import type { Action, Offer, PlayerView, Seat } from "../engine/types.ts";
import {
  actionFromCode,
  collectMoves,
  moveKey,
  packResponse,
  responseMoves,
  responseToOfferIndex,
} from "./buaa-montecarlo-moves.ts";
import { scoreWorld } from "./buaa-montecarlo-score.ts";
import { searchMove } from "./buaa-montecarlo-search.ts";
import { buildState } from "./buaa-montecarlo-state.ts";
import type { PendingOffer } from "./buaa-montecarlo-types.ts";
import { bot } from "./buaa-montecarlo.ts";

const letter = (card: number): string => "ABCDEFG"[card] ?? "";
const letters = (cards: readonly number[]): string => cards.map(letter).join("");

const actionKey = (action: Action): string => {
  if (action.action === "secret") {
    return `1${letter(action.card)}`;
  }
  if (action.action === "trade_off") {
    return `2${letters(action.cards)}`;
  }
  if (action.action === "gift") {
    return `3${letters(action.cards)}`;
  }
  return `4${letters(action.groups[0])}|${letters(action.groups[1])}`;
};

const compareKeys = (left: number, right: number): number => {
  const first = moveKey(left);
  const second = moveKey(right);
  if (first === second) {
    return 0;
  }
  return first < second ? -1 : 1;
};

const playRandomAction = (game: Game, seat: Seat, view: PlayerView, rng: Random): void => {
  const state = buildState(view);
  assert.equal(state.consistent, true);
  assert.equal(state.pending, null);
  const codes = collectMoves(state.myHand, state.used[state.me]);
  const expected = actionsFromHand(view.hand, view.actions_available).map(actionKey).toSorted();
  assert.deepStrictEqual(codes.map(moveKey).toSorted(), expected);
  const code = codes[rng.randrange(codes.length)] ?? 0;
  game.applyAction(seat, actionFromCode(code));
};

const playRandomChoice = (game: Game, seat: Seat, view: PlayerView, rng: Random): void => {
  const state = buildState(view);
  assert.equal(state.consistent, true);
  assert.notEqual(state.pending, null);
  const choices = legalChoices(game, seat);
  game.applyChoice(seat, choices[rng.randrange(choices.length)] ?? 0);
};

const randomStep = (game: Game, rng: Random): void => {
  const { waiting } = game;
  if (!waiting) {
    return;
  }
  const view = game.view(waiting.seat);
  if (waiting.kind === "action") {
    playRandomAction(game, waiting.seat, view, rng);
  } else {
    playRandomChoice(game, waiting.seat, view, rng);
  }
};

await test("state reconstruction stays consistent and matches engine move sets over random play", () => {
  for (let seed = 1; seed <= 4; seed += 1) {
    const game = new Game(seed);
    const rng = new Random(seed + 100);
    let steps = 0;
    while (game.winner === null && steps < 150) {
      randomStep(game, rng);
      steps += 1;
    }
    assert.ok(steps > 0);
  }
});

await test("gift responses enumerate distinct card types and map back to offer indexes", () => {
  const giftOffer: Offer = { kind: "gift", cards: [2, 2, 5] };
  const giftPending: PendingOffer = { kind: "gift", actor: 0, cards: [2, 2, 5] };
  assert.deepStrictEqual(responseMoves(giftPending).map(moveKey), ["-C", "-F"]);
  assert.equal(responseToOfferIndex(packResponse([5]), giftOffer), 2);
  assert.equal(responseToOfferIndex(packResponse([2]), giftOffer), 0);
});

await test("competition responses deduplicate equal groups and map sorted groups", () => {
  const sameGroups: [number[], number[]] = [
    [0, 1],
    [1, 0],
  ];
  const samePending: PendingOffer = { kind: "competition", actor: 0, groups: sameGroups };
  assert.deepStrictEqual(responseMoves(samePending).map(moveKey), ["-AB"]);
  assert.equal(responseToOfferIndex(packResponse([0, 1]), { kind: "competition", groups: sameGroups }), 0);

  const diffGroups: [number[], number[]] = [
    [0, 1],
    [3, 2],
  ];
  const diffPending: PendingOffer = { kind: "competition", actor: 0, groups: diffGroups };
  assert.deepStrictEqual(responseMoves(diffPending).map(moveKey), ["-AB", "-CD"]);
  assert.equal(responseToOfferIndex(packResponse([2, 3]), { kind: "competition", groups: diffGroups }), 1);
});

const zeroRow = (): number[] => Array.from({ length: 7 }, () => 0);

const scoreWorldWith = (marks: number[], mine: number[], theirs: number[]): number =>
  scoreWorld(
    {
      marks,
      hands: [zeroRow(), zeroRow()],
      regions: [mine, theirs],
      used: [
        [true, true, true, true],
        [true, true, true, true],
      ],
      pending: null,
      active: 0,
      needsDraw: false,
      deck: [],
    },
    0
  );

await test("resolved regions score majority wins and ties keep the existing mark", () => {
  const gOnly = [0, 0, 0, 0, 0, 0, 1];
  assert.ok(scoreWorldWith(zeroRow(), gOnly, zeroRow()) > 0);
  assert.ok(scoreWorldWith(zeroRow(), zeroRow(), gOnly) < 0);
  assert.ok(scoreWorldWith([0, 0, 0, 0, 0, 0, 1], gOnly, gOnly) > 0);
  assert.ok(scoreWorldWith([0, 0, 0, 0, 0, 0, -1], gOnly, gOnly) < 0);
});

await test("search is deterministic with a sample cap and falls back to the first key", () => {
  const game = new Game(3);
  const view = game.view(game.waiting?.seat ?? 0);
  const state = buildState(view);
  const codes = collectMoves(state.myHand, state.used[state.me]);
  const first = searchMove(state, codes, { maxSamples: 0 });
  assert.equal(first.code, [...codes].toSorted(compareKeys)[0]);
  const left = searchMove(state, codes, { maxSamples: 2 });
  const right = searchMove(state, codes, { maxSamples: 2 });
  assert.deepStrictEqual(left, right);
  assert.ok(codes.includes(left.code));
});

await test("the bot plays a single legal action and answers an even competition without searching", () => {
  const singleGame = new Game(5);
  const singleSeat = singleGame.waiting?.seat ?? 0;
  singleGame.hands[singleSeat] = [6];
  assert.deepStrictEqual(bot.chooseAction(singleGame.view(singleSeat)), { action: "secret", card: 6 });

  const offerGame = new Game(5);
  const offerSeat = offerGame.waiting?.seat ?? 0;
  offerGame.hands[offerSeat] = [0, 0, 1, 1, 2, 2, 3];
  offerGame.applyAction(offerSeat, {
    action: "competition",
    groups: [
      [0, 1],
      [1, 0],
    ],
  });
  const pendingView = offerGame.view(offerGame.waiting?.seat ?? 1);
  const choice = bot.respondOffer(pendingView, {
    kind: "competition",
    groups: [
      [0, 1],
      [1, 0],
    ],
  });
  assert.equal(choice, 0);
});
