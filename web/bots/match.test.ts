import assert from "node:assert/strict";
import test from "node:test";

import { actionsFromHand } from "../engine/moves.ts";
import { playMatch } from "./match.ts";
import type { BotSpec, MatchResult } from "./match.ts";
import type { FakeTransport } from "./test-transport.ts";
import { createFakeTransport } from "./test-transport.ts";
import type { BotRequest } from "./types.ts";

const hello = (name: string) => ({ name, version: "1" });

const policyHandler =
  (name: string) =>
  (message: BotRequest): unknown => {
    if (message.type === "hello") {
      return hello(name);
    }
    if (message.type === "choose_action") {
      const [action] = actionsFromHand(message.state.hand, message.state.actions_available);
      if (!action) {
        throw new Error("no legal action");
      }
      return { type: "action", id: message.id, action };
    }
    if (message.type === "respond_offer") {
      return { type: "choice", id: message.id, choice: 0 };
    }
    return undefined;
  };

const botPair = (
  first: (message: BotRequest) => unknown,
  second: (message: BotRequest) => unknown
): [BotSpec, BotSpec, FakeTransport, FakeTransport] => {
  const left = createFakeTransport(first);
  const right = createFakeTransport(second);
  return [{ name: "left", open: () => left.transport }, { name: "right", open: () => right.transport }, left, right];
};

const requestIds = (fake: FakeTransport): number[] =>
  fake.requests.flatMap((message) => ("id" in message ? [message.id] : []));

const expectedWinner = (winnerSeat: number): string => {
  if (winnerSeat === 0) {
    return "left";
  }
  if (winnerSeat === 1) {
    return "right";
  }
  return "draw";
};

const assertFinished = (fake: FakeTransport, result: MatchResult): void => {
  assert.equal(fake.requests[0]?.type, "hello");
  assert.deepStrictEqual(fake.requests.at(-1), {
    type: "game_over",
    winner_seat: result.winnerSeat,
    reason: result.reason,
    score: result.score,
  });
  assert.equal(fake.isClosed(), true);
  const ids = requestIds(fake);
  assert.deepStrictEqual(
    ids,
    ids.map((_, index) => index + 1)
  );
};

const illegalHandler = (message: BotRequest): unknown => {
  if (message.type === "hello") {
    return hello("bad");
  }
  if (message.type === "choose_action") {
    return { type: "action", id: message.id, action: { action: "secret", card: 99 } };
  }
  return undefined;
};

const wrongIdHandler = (message: BotRequest): unknown => {
  if (message.type === "hello") {
    return hello("bad");
  }
  if (message.type === "choose_action") {
    return { type: "action", id: message.id + 1, action: { action: "secret", card: 0 } };
  }
  return undefined;
};

const silentHandler = (message: BotRequest): unknown => (message.type === "hello" ? hello("slow") : undefined);

const brokenHandshakeHandler = (): unknown => "not an object";

await test("scripted bots play a full match and receive game_over", async () => {
  const [left, right, leftFake, rightFake] = botPair(policyHandler("left"), policyHandler("right"));
  const result = await playMatch([left, right], { seed: 42, timeoutMs: 2000 });
  assert.deepStrictEqual(result.bots, ["left", "right"]);
  assert.equal(result.reason, "normal");
  assert.equal(result.detail, "");
  assert.ok(result.rounds >= 1);
  assert.ok(result.moves.length > 0);
  assert.ok(result.winnerSeat >= -1 && result.winnerSeat <= 1);
  assert.equal(result.winner, expectedWinner(result.winnerSeat));
  assertFinished(leftFake, result);
  assertFinished(rightFake, result);
});

await test("an illegal action forfeits the match", async () => {
  const [left, right, leftFake, rightFake] = botPair(policyHandler("left"), illegalHandler);
  const result = await playMatch([left, right], { seed: 7, timeoutMs: 2000 });
  assert.equal(result.reason, "forfeit");
  assert.equal(result.winnerSeat, 0);
  assert.equal(result.winner, "left");
  assert.match(result.detail, /^seat 1: illegal action:/u);
  assert.equal(result.moves.length, 2);
  assert.equal(leftFake.requests.at(-1)?.type, "game_over");
  assert.equal(rightFake.requests.at(-1)?.type, "game_over");
});

await test("a mismatched reply forfeits the match", async () => {
  const [left, right] = botPair(wrongIdHandler, policyHandler("right"));
  const result = await playMatch([left, right], { seed: 7, timeoutMs: 2000 });
  assert.equal(result.reason, "forfeit");
  assert.equal(result.winnerSeat, 1);
  assert.equal(result.detail, "seat 0: action: reply does not match request 1");
});

await test("a timed out bot forfeits the match", async () => {
  const [left, right] = botPair(silentHandler, policyHandler("right"));
  const result = await playMatch([left, right], { seed: 7, timeoutMs: 20 });
  assert.equal(result.reason, "forfeit");
  assert.equal(result.winnerSeat, 1);
  assert.match(result.detail, /^seat 0: action: slow timed out after /u);
});

await test("a failed handshake forfeits before any move", async () => {
  const [left, right, leftFake, rightFake] = botPair(brokenHandshakeHandler, policyHandler("right"));
  const result = await playMatch([left, right], { seed: 7, timeoutMs: 2000 });
  assert.equal(result.reason, "forfeit");
  assert.equal(result.winnerSeat, 1);
  assert.equal(result.detail, "seat 0: handshake: handshake reply must be an object");
  assert.deepStrictEqual(result.moves, []);
  assert.deepStrictEqual(
    leftFake.requests.map((message) => message.type),
    ["hello", "game_over"]
  );
  assert.deepStrictEqual(rightFake.requests, []);
});
