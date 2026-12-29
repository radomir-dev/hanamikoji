import assert from "node:assert/strict";
import test from "node:test";

import { Game } from "../engine/rules.ts";
import type { Offer } from "../engine/types.ts";
import { BotConnection } from "./bot-connection.ts";
import { BotTimeoutError } from "./bot-timeout-error.ts";
import { BotError } from "./errors.ts";
import { createFakeTransport } from "./test-transport.ts";
import type { BotRequest } from "./types.ts";

const view = new Game(42).view(0);
const offer: Offer = { kind: "gift", cards: [0, 1, 2] };

const respondHello = (message: BotRequest): unknown => {
  if (message.type === "hello") {
    return { name: "alpha", version: "2.3" };
  }
  if (message.type === "choose_action") {
    return { type: "action", id: message.id, action: { action: "secret", card: 0 } };
  }
  if (message.type === "respond_offer") {
    return { type: "choice", id: message.id, choice: 1 };
  }
  return undefined;
};

await test("handshake and requests follow the protocol", async () => {
  const fake = createFakeTransport(respondHello);
  const connection = new BotConnection(fake.transport, { timeoutMs: 2000, name: "spec" });
  await connection.start();
  assert.equal(connection.name, "alpha");
  assert.equal(connection.version, "2.3");
  assert.deepStrictEqual(fake.requests[0], { type: "hello", protocol: 1, time_limit_ms: 2000 });
  assert.deepStrictEqual(await connection.chooseAction(view), { action: "secret", card: 0 });
  assert.deepStrictEqual(fake.requests[1], { type: "choose_action", id: 1, state: view });
  assert.equal(await connection.respondOffer(view, offer), 1);
  assert.deepStrictEqual(fake.requests[2], { type: "respond_offer", id: 2, state: view, offer });
  connection.finish({ winner_seat: 0, reason: "normal", score: [11, 0] });
  assert.deepStrictEqual(fake.requests.at(-1), {
    type: "game_over",
    winner_seat: 0,
    reason: "normal",
    score: [11, 0],
  });
  assert.equal(fake.isClosed(), true);
});

const startConnection = async (handler: (message: BotRequest) => unknown) => {
  const fake = createFakeTransport(handler);
  const connection = new BotConnection(fake.transport, { timeoutMs: 2000 });
  await connection.start();
  return { fake, connection };
};

await test("a non-object handshake reply is rejected", async () => {
  const fake = createFakeTransport(() => "not an object");
  const connection = new BotConnection(fake.transport, { timeoutMs: 2000 });
  await assert.rejects(
    connection.start(),
    (error: unknown) => error instanceof BotError && error.message === "handshake reply must be an object"
  );
});

await test("mismatched replies fail with BotError", async () => {
  const wrongId = await startConnection((message) => {
    if (message.type === "hello") {
      return { name: "a", version: "1" };
    }
    return { type: "action", id: 99, action: { action: "secret", card: 0 } };
  });
  await assert.rejects(wrongId.connection.chooseAction(view), /reply does not match request 1/u);

  const wrongType = await startConnection((message) => {
    if (message.type === "hello") {
      return { name: "a", version: "1" };
    }
    return { type: "choice", id: 1, choice: 0 };
  });
  await assert.rejects(wrongType.connection.chooseAction(view), /expected reply type 'action', got 'choice'/u);
});

await test("a silent bot times out", async () => {
  const fake = createFakeTransport((message) =>
    message.type === "hello" ? { name: "alpha", version: "1" } : undefined
  );
  const connection = new BotConnection(fake.transport, { timeoutMs: 20 });
  await connection.start();
  await assert.rejects(
    connection.chooseAction(view),
    (error: unknown) => error instanceof BotTimeoutError && error.message === "alpha timed out after 0.02s"
  );
});

await test("a silent handshake times out with the startup grace", async () => {
  const fake = createFakeTransport(() => {});
  const connection = new BotConnection(fake.transport, { timeoutMs: 20, startupTimeoutMs: 20, name: "slow" });
  await assert.rejects(
    connection.start(),
    (error: unknown) => error instanceof BotTimeoutError && error.message === "slow timed out after 0.02s"
  );
});

await test("transport failure rejects pending and later requests", async () => {
  const fake = createFakeTransport((message) => (message.type === "hello" ? { name: "a", version: "1" } : undefined));
  const connection = new BotConnection(fake.transport, { timeoutMs: 2000 });
  await connection.start();
  const pending = connection.chooseAction(view);
  fake.fail("worker crashed");
  await assert.rejects(pending, /worker crashed/u);
  await assert.rejects(connection.chooseAction(view), /worker crashed/u);
});

await test("unsolicited messages are ignored", async () => {
  const fake = createFakeTransport((message) => (message.type === "hello" ? { name: "a", version: "1" } : undefined));
  const connection = new BotConnection(fake.transport, { timeoutMs: 2000 });
  await connection.start();
  fake.reply({ type: "action", id: 7, action: { action: "secret", card: 0 } });
  assert.equal(fake.requests.length, 1);
});
