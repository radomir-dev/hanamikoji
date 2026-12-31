import type { Offer, Seat } from "@/engine/types.ts";
import { IllegalMoveError } from "@/engine/validation.ts";
import { encodeToken } from "@/lib/state-codec.ts";
import { add } from "@/review/log-store.ts";

import type { LocalPlaySession } from "./local-session.ts";
import { BOT, HUMAN } from "./play-engine.ts";
import { buildRawLog } from "./session-log.ts";
import type { DecisionRecord } from "./session-log.ts";
import type { PlayOffer } from "./types.ts";

const errorText = (error: unknown): string => (error instanceof Error ? error.message : String(error));

export const offerOf = (session: LocalPlaySession): PlayOffer | null => {
  const pending = session.game.pendingOffer;
  if (pending === null) {
    return null;
  }
  if (pending.kind === "gift") {
    return { kind: "gift", cards: [...pending.cards] };
  }
  return { kind: "competition", groups: [pending.groups[0], pending.groups[1]] };
};

const reviewUrlFor = async (raw: unknown): Promise<string> => {
  try {
    const token = await encodeToken(raw);
    return `/reviewer?log=${token}`;
  } catch {
    return "/reviewer?upload=1";
  }
};

export const buildLog = async (session: LocalPlaySession): Promise<void> => {
  if (import.meta.env.VITE_PUBLIC === "1" || session.rawLog !== null || session.logId !== null) {
    return;
  }
  const opponent = session.mode === "bots" ? session.info(HUMAN) : null;
  const raw = buildRawLog({
    game: session.game,
    bot: session.info(BOT),
    decisions: session.decisions,
    error: session.error,
    opponent,
  });
  session.rawLog = raw;
  const stored = add(raw, "played");
  session.logId = stored.ok ? stored.id : `play-${session.seed}`;
  session.reviewUrl = await reviewUrlFor(raw);
  session.downloadUrl = URL.createObjectURL(new Blob([JSON.stringify(raw, null, 2)], { type: "application/json" }));
};

export const finishIfOver = async (session: LocalPlaySession): Promise<void> => {
  if (session.game.winner !== null) {
    session.closeClients();
    await buildLog(session);
  }
};

const offerToEngine = (offer: PlayOffer): Offer => {
  if (offer.kind === "gift") {
    return { kind: "gift", cards: [...offer.cards] };
  }
  const first = [...(offer.groups[0] ?? [])];
  const second = [...(offer.groups[1] ?? [])];
  return { kind: "competition", groups: [first, second] };
};

interface AskRequest {
  client: NonNullable<LocalPlaySession["botClient"]>;
  session: LocalPlaySession;
  kind: string;
  offer: PlayOffer | null;
  seat: Seat;
}

const performAsk = async ({ client, session, kind, offer, seat }: AskRequest): Promise<Record<string, unknown>> => {
  if (kind === "choose_action") {
    return { type: "action", id: 1, action: await client.chooseAction(session.game.view(seat)) };
  }
  if (offer === null) {
    throw new Error("offer is missing");
  }
  return { type: "choice", id: 1, choice: await client.respondOffer(session.game.view(seat), offerToEngine(offer)) };
};

const startDecision = (session: LocalPlaySession, kind: string, offer: PlayOffer | null, seat: Seat) => {
  const record: DecisionRecord = { kind, round: session.game.round + 1, offer };
  if (session.mode === "bots") {
    record.seat = seat;
  }
  session.decisions.push(record);
  return record;
};

export const askBot = async (
  session: LocalPlaySession,
  kind: string,
  offer: PlayOffer | null,
  seat: Seat
): Promise<Record<string, unknown> | null> => {
  const client = session.botFor(seat);
  if (client === null) {
    session.fail("bot process is not running");
    return null;
  }
  const record = startDecision(session, kind, offer, seat);
  const started = performance.now();
  try {
    const reply = await performAsk({ client, session, kind, offer, seat });
    record.latency_ms = Math.round((performance.now() - started) * 100) / 10;
    record.reply = structuredClone(reply);
    return reply;
  } catch (error) {
    record.latency_ms = Math.round((performance.now() - started) * 100) / 10;
    record.error = errorText(error);
    session.fail(`bot ${kind}: ${record.error}`);
    return null;
  }
};

const applyStep = (session: LocalPlaySession, seat: Seat, reply: Record<string, unknown>): void => {
  try {
    if (session.game.waiting.kind === "action") {
      session.game.applyAction(seat, reply.action);
    } else if (session.game.waiting.kind === "choice") {
      session.game.applyChoice(seat, reply.choice);
    }
  } catch (error) {
    if (error instanceof IllegalMoveError) {
      session.fail(`bot illegal move: ${error.message}`);
      return;
    }
    throw error;
  }
};

export const botStep = async (session: LocalPlaySession, seat: Seat): Promise<void> => {
  const { waiting } = session.game;
  if (waiting.kind === "action") {
    const reply = await askBot(session, "choose_action", offerOf(session), seat);
    if (reply !== null) {
      applyStep(session, seat, reply);
    }
    return;
  }
  if (waiting.kind === "choice") {
    const reply = await askBot(session, "respond_offer", offerOf(session), seat);
    if (reply !== null) {
      applyStep(session, seat, reply);
    }
    return;
  }
  session.fail(`unexpected game state: ${waiting.kind}`);
};

export const advance = async (session: LocalPlaySession): Promise<void> => {
  if (session.closed) {
    return;
  }
  if (session.mode === "bots") {
    await finishIfOver(session);
    return;
  }
  if (session.error !== null || session.game.winner !== null || session.game.waiting.kind === "round_end") {
    await finishIfOver(session);
    return;
  }
  if (session.game.waiting.seat === HUMAN) {
    await finishIfOver(session);
    return;
  }
  await botStep(session, session.game.waiting.seat);
  await advance(session);
};
