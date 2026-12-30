import { CARD_COUNT } from "../engine/types.ts";
import { IllegalMoveError, cardInt } from "../engine/validation.ts";
import type { DebugGame } from "./debug-game.ts";
import { BOT, CARD_COUNTS, HUMAN, cardCounts, otherSeat } from "./debug-types.ts";

const botUnseenCounts = (game: DebugGame): number[] => {
  const counts: number[] = [...CARD_COUNTS];
  for (let geisha = 0; geisha < counts.length; geisha += 1) {
    counts[geisha] = (counts[geisha] ?? 0) - (game.public[HUMAN][geisha] ?? 0) - (game.public[BOT][geisha] ?? 0);
  }
  for (const card of [...game.hands[BOT], ...game.discards[BOT]]) {
    counts[card] = (counts[card] ?? 0) - 1;
  }
  for (const card of game.secrets) {
    if (card !== null) {
      counts[card] = (counts[card] ?? 0) - 1;
    }
  }
  return counts;
};

const placeSecrets = (game: DebugGame): void => {
  for (const seat of [0, 1] as const) {
    const secret = game.secrets[seat];
    if (secret !== null) {
      game.place(seat, secret);
    }
  }
};

const updateMarks = (game: DebugGame): void => {
  for (let geisha = 0; geisha < CARD_COUNT; geisha += 1) {
    const mine = game.public[0][geisha] ?? 0;
    const theirs = game.public[1][geisha] ?? 0;
    if (mine > theirs) {
      game.marks[geisha] = 0;
    } else if (theirs > mine) {
      game.marks[geisha] = 1;
    }
  }
};

const compareScores = (game: DebugGame): number => {
  const score0 = game.score(0);
  const score1 = game.score(1);
  if (score0 === score1) {
    return -1;
  }
  return score0 > score1 ? 0 : 1;
};

const winnerAfterRound = (game: DebugGame): number | null => {
  const qualifies = [0, 1].map((seat) => game.geishaCount(seat) >= 4 || game.score(seat) >= 11);
  if (!qualifies.some(Boolean)) {
    return null;
  }
  if (qualifies.every(Boolean)) {
    return compareScores(game);
  }
  return qualifies[0] === true ? 0 : 1;
};

const tiebreak = (game: DebugGame): number => {
  const byScore = compareScores(game);
  if (byScore !== -1) {
    return byScore;
  }
  const geishas0 = game.geishaCount(0);
  const geishas1 = game.geishaCount(1);
  if (geishas0 === geishas1) {
    return -1;
  }
  return geishas0 > geishas1 ? 0 : 1;
};

const prepareBox = (game: DebugGame): void => {
  game.boxInfo = { bot: botUnseenCounts(game), opponent: cardCounts(game.hands[HUMAN]) };
  if (game.unknownTradeOff === 0 && game.hands[HUMAN].length === 1) {
    game.removed = game.hands[HUMAN].pop() ?? null;
  }
};

const advanceDebugRound = (game: DebugGame): void => {
  if (game.round + 1 >= game.maxRounds) {
    game.winner = tiebreak(game);
    game.waiting = { kind: "none", seat: HUMAN };
    return;
  }
  game.round += 1;
  game.firstPlayer = otherSeat(game.firstPlayer);
  game.resetRoundFields();
};

export const scoreDebugRound = (game: DebugGame): void => {
  prepareBox(game);
  placeSecrets(game);
  updateMarks(game);
  const winner = winnerAfterRound(game);
  if (winner !== null) {
    game.winner = winner;
    game.waiting = { kind: "none", seat: HUMAN };
    return;
  }
  advanceDebugRound(game);
};

export const drawDebugCard = (game: DebugGame, rawCard: unknown): void => {
  if (game.waiting.kind !== "draw" || game.waiting.seat !== BOT) {
    throw new IllegalMoveError("bot is not waiting for a draw");
  }
  const card = cardInt(rawCard);
  const index = game.hands[HUMAN].indexOf(card);
  if (index === -1) {
    throw new IllegalMoveError(`card ${card} is not in the remaining pool`);
  }
  game.hands[HUMAN].splice(index, 1);
  game.hands[BOT].push(card);
  game.hands[BOT] = game.hands[BOT].toSorted((a, b) => a - b);
  game.drawn = card;
  game.waiting = { kind: "action", seat: BOT };
};

export const finishDebugTurn = (game: DebugGame): void => {
  game.turnsTaken += 1;
  game.drawn = null;
  if (game.turnsTaken === 8) {
    game.scoreRound();
    return;
  }
  const active = game.activePlayer();
  game.drawn = null;
  if (game.drawPile.length > 0) {
    game.drawPile.pop();
  }
  game.waiting = active === BOT ? { kind: "draw", seat: BOT } : { kind: "action", seat: HUMAN };
};
