import { emptyGeishaRow, fullDeck, sortedCards } from "../engine/cards.ts";
import { CARD_COUNT, otherSeat } from "../engine/types.ts";
import type { PlayGame } from "./play-engine.ts";
import type { PlayDeal } from "./play-types.ts";

export const SEAT_IDS = ["bot", "human"] as const;

export const nextMeta = (game: PlayGame): [number, number] => {
  game.moveId += 1;
  return [game.moveId, Math.round((performance.now() - game.started) * 1000) / 1000];
};

export const recordOf = (game: PlayGame) => {
  if (game.roundRecord === null) {
    throw new Error("no active round");
  }
  return game.roundRecord;
};

const buildDeal = (game: PlayGame): PlayDeal => {
  const { drawn } = game;
  if (drawn === null) {
    throw new Error("round setup did not draw a card");
  }
  const hand = game.hands[game.firstPlayer];
  const index = hand.indexOf(drawn);
  const firstHand = hand.filter((_, position) => position !== index);
  return {
    first_player: game.firstPlayer,
    first_hand: sortedCards(firstHand),
    second_hand: sortedCards([...game.hands[otherSeat(game.firstPlayer)]]),
    start_draw: drawn,
    later_draws: [],
    removed: game.removed,
  };
};

export const appendDraw = (game: PlayGame, active: number, drawn: number): void => {
  if (game.turnsTaken === 0 || game.roundRecord === null) {
    return;
  }
  game.roundRecord.deal.later_draws.push(drawn);
  const [moveId, time] = nextMeta(game);
  game.roundRecord.events.push({ kind: "draw", actor: SEAT_IDS[active], card: drawn, move_id: moveId, time });
};

export const drawAndWait = (game: PlayGame): void => {
  const active = game.activePlayer();
  const card = game.drawPile.pop();
  if (card === undefined) {
    throw new Error("draw pile is empty");
  }
  game.hands[active].push(card);
  game.hands[active] = sortedCards(game.hands[active]);
  game.drawn = card;
  game.waiting = { kind: "action", seat: active };
  game.appendDraw(active, card);
};

const resetRound = (game: PlayGame): void => {
  game.public = [emptyGeishaRow(), emptyGeishaRow()];
  game.secrets = [null, null];
  game.discards = [[], []];
  game.used = [new Set(), new Set()];
  game.turnsTaken = 0;
  game.pendingOffer = null;
  game.history = [];
  game.drawn = null;
};

export const setupRound = (game: PlayGame): void => {
  const deck = fullDeck();
  game.rng.shuffle(deck);
  game.hands = [sortedCards(deck.slice(0, 6)), sortedCards(deck.slice(6, 12))];
  game.removed = deck[12] ?? 0;
  game.drawPile = deck.slice(13);
  resetRound(game);
  if (game.roundRecords.length === 0) {
    game.firstPlayer = game.initialFirstPlayer;
  }
  game.drawAndWait();
  game.roundRecord = { number: game.round + 1, deal: buildDeal(game), events: [] };
  game.roundRecords.push(game.roundRecord);
};

const compareScores = (game: PlayGame): number => {
  const score0 = game.score(0);
  const score1 = game.score(1);
  if (score0 === score1) {
    return -1;
  }
  return score0 > score1 ? 0 : 1;
};

const winnerAfterRound = (game: PlayGame): number | null => {
  const qualifies = [0, 1].map((seat) => game.geishaCount(seat) >= 4 || game.score(seat) >= 11);
  if (!qualifies.some(Boolean)) {
    return null;
  }
  if (qualifies.every(Boolean)) {
    return compareScores(game);
  }
  return qualifies[0] === true ? 0 : 1;
};

const tiebreak = (game: PlayGame): number => {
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

const placeSecrets = (game: PlayGame): void => {
  for (const seat of [0, 1] as const) {
    const secret = game.secrets[seat];
    if (secret !== null) {
      game.place(seat, secret);
    }
  }
};

const updateMarks = (game: PlayGame): void => {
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

export const scoreRound = (game: PlayGame): void => {
  placeSecrets(game);
  updateMarks(game);
  const [moveId, time] = nextMeta(game);
  game.record().events.push({ kind: "score", favor_checks: [], move_id: moveId, time });
  const winner = winnerAfterRound(game);
  if (winner !== null) {
    game.winner = winner;
  } else if (game.round + 1 >= game.maxRounds) {
    game.winner = tiebreak(game);
  }
  game.waiting = { kind: "round_end", seat: game.firstPlayer };
};

export const finishTurn = (game: PlayGame): void => {
  game.turnsTaken += 1;
  game.drawn = null;
  if (game.turnsTaken === 8) {
    game.scoreRound();
    return;
  }
  game.drawAndWait();
};

export const nextRound = (game: PlayGame): void => {
  if (game.waiting.kind !== "round_end" || game.winner !== null) {
    throw new Error("round is not finished");
  }
  game.historyArchive.push(structuredClone(game.history));
  game.round += 1;
  game.firstPlayer = otherSeat(game.firstPlayer);
  game.setupRound();
};
