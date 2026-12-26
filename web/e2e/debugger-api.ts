import type { APIRequestContext } from "@playwright/test";

const BOT = "random";
const HAND = [0, 1, 2, 3, 4, 5];
const MAX_STEPS = 250;
const ATTEMPTS = 3;

export interface DebuggerSession {
  phase: string;
  state: string;
  available: string[];
  pool: number[];
}

interface Command {
  path: string;
  body: object;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const isNumberArray = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every((item) => typeof item === "number");

const parseSession = (value: unknown): DebuggerSession => {
  const session = isRecord(value) ? value.session : null;
  if (!isRecord(session)) {
    throw new Error("response has no session");
  }
  const { phase, state, available_actions: available, hands } = session;
  if (typeof phase !== "string" || typeof state !== "string" || !Array.isArray(available) || !isRecord(hands)) {
    throw new Error("unexpected session shape");
  }
  const pool = hands.human;
  if (!isNumberArray(pool)) {
    throw new Error("unexpected hand shape");
  }
  return { phase, state, available: available.filter((name): name is string => typeof name === "string"), pool };
};

const post = async (request: APIRequestContext, path: string, body: object): Promise<DebuggerSession> => {
  const response = await request.post(path, { data: body });
  const data: unknown = await response.json();
  if (!response.ok()) {
    throw new Error(`${path} failed: ${response.status()} ${JSON.stringify(data)}`);
  }
  return parseSession(data);
};

const humanAction = (session: DebuggerSession): Command => {
  const { available, pool } = session;
  if (available.includes("secret")) {
    return { path: "/api/session/action", body: { action: { action: "secret" } } };
  }
  if (available.includes("trade_off")) {
    return { path: "/api/session/action", body: { action: { action: "trade_off" } } };
  }
  if (available.includes("gift")) {
    return { path: "/api/session/action", body: { action: { action: "gift", cards: pool.slice(0, 3) } } };
  }
  return {
    path: "/api/session/action",
    body: { action: { action: "competition", groups: [pool.slice(0, 2), pool.slice(2, 4)] } },
  };
};

const commandFor = (session: DebuggerSession): Command => {
  switch (session.phase) {
    case "human_action": {
      return humanAction(session);
    }
    case "bot_draw": {
      return { path: "/api/session/draw", body: { card: session.pool[0] } };
    }
    case "bot_decision": {
      return { path: "/api/session/confirm", body: {} };
    }
    case "bot_action": {
      return { path: "/api/session/calculate", body: {} };
    }
    case "human_choice": {
      return { path: "/api/session/choice", body: { choice: 0 } };
    }
    case "reveal_secret": {
      return { path: "/api/session/reveal", body: { card: session.pool[0] } };
    }
    case "setup": {
      return { path: "/api/session/hand", body: { cards: HAND } };
    }
    default: {
      throw new Error(`cannot advance from phase ${session.phase}`);
    }
  }
};

const drive = async (
  request: APIRequestContext,
  session: DebuggerSession,
  target: string,
  remaining: number
): Promise<string | null> => {
  if (session.phase === target) {
    return session.state;
  }
  if (session.phase === "game_over" || remaining <= 0) {
    return null;
  }
  const command = commandFor(session);
  const next = await post(request, command.path, command.body);
  return await drive(request, next, target, remaining - 1);
};

const debuggerAttempt = async (request: APIRequestContext, target: string, remaining: number): Promise<string> => {
  const session = await post(request, "/api/session", { bot: BOT, hand: HAND, first_player: 0 });
  const state = await drive(request, session, target, MAX_STEPS);
  if (state !== null) {
    return state;
  }
  if (remaining <= 0) {
    throw new Error(`could not reach ${target}`);
  }
  return await debuggerAttempt(request, target, remaining - 1);
};

export const debuggerStateAt = async (request: APIRequestContext, target: string): Promise<string> =>
  await debuggerAttempt(request, target, ATTEMPTS);
