import { applyGameAction, applyGameChoice } from "./actions.ts";
import { emptyGeishaRow, fullDeck, sortedCards } from "./cards.ts";
import { Random } from "./rng.ts";
import { GEISHA_VALUES, otherSeat, seatOf } from "./types.ts";
import type { ActionName, HistoryEntry, Pending, PlayerView, Seat, Waiting } from "./types.ts";
import { playerView } from "./views.ts";

const SEATS: Seat[] = [0, 1];
export const MAX_ROUNDS_DEFAULT = 100;
const CARD_COUNT = GEISHA_VALUES.length;

export class Game {
  seed: number | bigint;
  maxRounds: number;
  rng: Random;
  round = 0;
  firstPlayer: Seat = 0;
  marks: number[] = [-1, -1, -1, -1, -1, -1, -1];
  turnsTaken = 0;
  winner: number | null = null;
  waiting: Waiting | null = null;
  pending: Pending | null = null;
  drawn: number | null = null;
  hands: [number[], number[]] = [[], []];
  removed = 0;
  drawPile: number[] = [];
  public: [number[], number[]] = [emptyGeishaRow(), emptyGeishaRow()];
  secrets: [number | null, number | null] = [null, null];
  discards: [number[], number[]] = [[], []];
  used: [Set<ActionName>, Set<ActionName>] = [new Set(), new Set()];
  history: HistoryEntry[] = [];

  constructor(seed: number | bigint, maxRounds = MAX_ROUNDS_DEFAULT) {
    this.seed = seed;
    this.maxRounds = maxRounds;
    this.rng = new Random(seed);
    this.setupRound();
  }

  activePlayer(): Seat {
    return this.turnsTaken % 2 === 0 ? this.firstPlayer : otherSeat(this.firstPlayer);
  }

  score(player: number): number {
    let total = 0;
    for (const [geisha, value] of GEISHA_VALUES.entries()) {
      if (this.marks[geisha] === player) {
        total += value;
      }
    }
    return total;
  }

  geishaCount(player: number): number {
    return this.marks.filter((owner) => owner === player).length;
  }

  view(player: Seat): PlayerView {
    return playerView(this, player);
  }

  applyAction(player: Seat, rawAction: unknown): void {
    applyGameAction(this, player, rawAction);
  }

  applyChoice(player: Seat, rawChoice: unknown): void {
    applyGameChoice(this, player, rawChoice);
  }

  place(player: Seat, card: number): void {
    const row = this.public[player];
    row[card] = (row[card] ?? 0) + 1;
  }

  finishTurn(): void {
    this.turnsTaken += 1;
    this.drawn = null;
    if (this.turnsTaken === 8) {
      this.scoreRound();
      return;
    }
    this.drawAndWait();
  }

  scoreRound(): void {
    this.placeSecrets();
    this.updateMarks();
    const winner = this.winnerAfterRound();
    if (winner !== null) {
      this.winner = winner;
      this.waiting = null;
      return;
    }
    if (this.round + 1 >= this.maxRounds) {
      this.winner = this.tiebreak();
      this.waiting = null;
      return;
    }
    this.round += 1;
    this.firstPlayer = otherSeat(this.firstPlayer);
    this.setupRound();
  }

  private placeSecrets(): void {
    for (const seat of SEATS) {
      const secret = this.secrets[seat];
      if (secret !== null) {
        this.place(seat, secret);
      }
    }
  }

  private updateMarks(): void {
    for (let geisha = 0; geisha < CARD_COUNT; geisha += 1) {
      const mine = this.public[0][geisha] ?? 0;
      const theirs = this.public[1][geisha] ?? 0;
      if (mine > theirs) {
        this.marks[geisha] = 0;
      } else if (theirs > mine) {
        this.marks[geisha] = 1;
      }
    }
  }

  private setupRound(): void {
    const deck = fullDeck();
    this.rng.shuffle(deck);
    this.hands = [sortedCards(deck.slice(0, 6)), sortedCards(deck.slice(6, 12))];
    this.removed = deck[12] ?? 0;
    this.drawPile = deck.slice(13);
    this.public = [emptyGeishaRow(), emptyGeishaRow()];
    this.secrets = [null, null];
    this.discards = [[], []];
    this.used = [new Set(), new Set()];
    this.turnsTaken = 0;
    this.pending = null;
    this.history = [];
    this.drawAndWait();
  }

  private drawAndWait(): void {
    const active = this.activePlayer();
    const card = this.drawPile.pop();
    if (card === undefined) {
      throw new Error("draw pile is empty");
    }
    this.hands[active].push(card);
    this.hands[active] = sortedCards(this.hands[active]);
    this.drawn = card;
    this.waiting = { kind: "action", seat: active };
  }

  private winnerAfterRound(): number | null {
    const qualifies = SEATS.map((seat) => this.geishaCount(seat) >= 4 || this.score(seat) >= 11);
    const anyQualifies = qualifies.some(Boolean);
    const allQualify = qualifies.every(Boolean);
    if (!anyQualifies) {
      return null;
    }
    if (!allQualify) {
      return seatOf(qualifies[0] === true ? 0 : 1);
    }
    const score0 = this.score(0);
    const score1 = this.score(1);
    if (score0 !== score1) {
      return score0 > score1 ? 0 : 1;
    }
    return -1;
  }

  private tiebreak(): number {
    const score0 = this.score(0);
    const score1 = this.score(1);
    if (score0 !== score1) {
      return score0 > score1 ? 0 : 1;
    }
    const geishas0 = this.geishaCount(0);
    const geishas1 = this.geishaCount(1);
    if (geishas0 !== geishas1) {
      return geishas0 > geishas1 ? 0 : 1;
    }
    return -1;
  }
}
