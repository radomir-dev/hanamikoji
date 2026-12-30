import { fullDeck, sortedCards } from "../engine/cards.ts";
import { IllegalMoveError } from "../engine/validation.ts";
import type { DebugGame } from "./debug-game.ts";
import { BOT, HUMAN, validateBotHand } from "./debug-types.ts";

const remainingPool = (hand: number[]): number[] => {
  const pool = fullDeck();
  for (const card of hand) {
    const index = pool.indexOf(card);
    if (index !== -1) {
      pool.splice(index, 1);
    }
  }
  return sortedCards(pool);
};

export const setupDebugRound = (game: DebugGame, botHand: unknown): void => {
  if (game.waiting.kind !== "setup") {
    throw new IllegalMoveError("round is already in progress");
  }
  const hand = validateBotHand(botHand);
  game.removed = null;
  game.secretPending = false;
  game.unknownTradeOff = 0;
  game.boxInfo = null;
  game.hands = [remainingPool(hand), hand];
  game.drawPile = Array.from({ length: 7 }, () => 0);
  const active = game.activePlayer();
  game.waiting = active === BOT ? { kind: "draw", seat: BOT } : { kind: "action", seat: HUMAN };
  game.drawn = null;
};
