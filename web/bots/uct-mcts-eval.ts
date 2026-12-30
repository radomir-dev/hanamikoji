import type { Game } from "../engine/rules.ts";
import { otherSeat } from "../engine/types.ts";
import type { Seat } from "../engine/types.ts";

const clamp = (value: number): number => Math.min(0.95, Math.max(0.05, value));

export const evaluateGame = (game: Game, rootSeat: Seat): number => {
  if (game.winner === rootSeat) {
    return 1;
  }
  if (game.winner !== null) {
    return game.winner === -1 ? 0.5 : 0;
  }
  const opp = otherSeat(rootSeat);
  const points = game.score(rootSeat) - game.score(opp);
  const geishas = game.geishaCount(rootSeat) - game.geishaCount(opp);
  // Undecided round: nudge toward the leader by points and geishas.
  return clamp(0.5 + 0.01 * points + 0.02 * geishas);
};
