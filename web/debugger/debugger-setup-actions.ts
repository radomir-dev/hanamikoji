import { CARD_COUNTS } from "../components/cards.tsx";
import { parseHand } from "./debugger-api.ts";
import { newGame, startRound, startSession } from "./debugger-commands.ts";
import type { DebuggerContext } from "./debugger-context.ts";
import type { Card } from "./types.ts";

const appendHandCard = (value: string, card: Card) => {
  const hand = parseHand(value);
  if (hand.length >= 6) {
    return value;
  }
  const limit = CARD_COUNTS[card] ?? 0;
  if (hand.filter((c) => c === card).length >= limit) {
    return value;
  }
  return [...hand, card].join("");
};

const dropHandCard = (value: string, index: number) => {
  const next = parseHand(value);
  next.splice(index, 1);
  return next.join("");
};

export const buildSetupHandlers = (ctx: DebuggerContext) => ({
  handleAddHandCard: (card: Card) => {
    void ctx.setSetupHandParam((value) => appendHandCard(value, card), { history: "replace" });
  },
  handleRemoveHandCard: (index: number) => {
    void ctx.setSetupHandParam((value) => dropHandCard(value, index), { history: "replace" });
  },
  handleStartRound: () => {
    void startRound(ctx);
  },
  handleBotChange: (value: string) => {
    void ctx.setBotParam(value, { history: "replace" });
    void startSession(ctx, { bot: value, first: ctx.firstParam });
  },
  handleFirstChange: (value: number) => {
    void ctx.setFirstParam(value, { history: "replace" });
    void startSession(ctx, { bot: ctx.effectiveBot, first: value });
  },
  handleNewGame: () => {
    void newGame(ctx);
  },
});
