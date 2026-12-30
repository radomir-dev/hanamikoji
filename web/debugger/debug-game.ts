import { emptyGeishaRow } from "../engine/cards.ts";
import { CARD_COUNT, GEISHA_VALUES } from "../engine/types.ts";
import type { ActionName, HistoryEntry, Pending, PlayerView, Seat } from "../engine/types.ts";
import { IllegalMoveError, cardInt } from "../engine/validation.ts";
import { playerView } from "../engine/views.ts";
import { applyDebugAction, applyDebugChoice, applyHiddenDebugAction } from "./debug-actions.ts";
import { drawDebugCard, finishDebugTurn, scoreDebugRound } from "./debug-scoring.ts";
import { setupDebugRound } from "./debug-setup.ts";
import { HUMAN, otherSeat } from "./debug-types.ts";
import type { DebugWaiting } from "./debug-types.ts";

export { BOT, HUMAN, cardCounts, otherSeat, trivialOfferChoice, validateBotHand } from "./debug-types.ts";

export class DebugGame {
  seed = 0;
  maxRounds: number;
  round = 0;
  firstPlayer: Seat;
  matchFirstPlayer: Seat;
  marks: number[] = Array.from({ length: CARD_COUNT }, () => -1);
  turnsTaken = 0;
  winner: number | null = null;
  waiting: DebugWaiting = { kind: "setup", seat: HUMAN };
  pending: Pending | null = null;
  drawn: number | null = null;
  hands: [number[], number[]] = [[], []];
  removed: number | null = null;
  drawPile: number[] = [];
  public: [number[], number[]] = [emptyGeishaRow(), emptyGeishaRow()];
  secrets: [number | null, number | null] = [null, null];
  discards: [number[], number[]] = [[], []];
  used: [Set<ActionName>, Set<ActionName>] = [new Set(), new Set()];
  history: HistoryEntry[] = [];
  secretPending = false;
  unknownTradeOff = 0;
  boxInfo: { bot: number[]; opponent: number[] } | null = null;

  constructor(firstPlayer: Seat = HUMAN, maxRounds = 100) {
    this.firstPlayer = firstPlayer;
    this.matchFirstPlayer = firstPlayer;
    this.maxRounds = maxRounds;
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

  place(player: Seat, card: number): void {
    const row = this.public[player];
    row[card] = (row[card] ?? 0) + 1;
  }

  resetRoundFields(): void {
    this.hands = [[], []];
    this.drawPile = [];
    this.public = [emptyGeishaRow(), emptyGeishaRow()];
    this.secrets = [null, null];
    this.discards = [[], []];
    this.used = [new Set(), new Set()];
    this.turnsTaken = 0;
    this.pending = null;
    this.history = [];
    this.drawn = null;
    this.secretPending = false;
    this.unknownTradeOff = 0;
    this.waiting = { kind: "setup", seat: HUMAN };
  }

  setupRound(botHand: unknown): void {
    setupDebugRound(this, botHand);
  }

  supplyBotDraw(rawCard: unknown): void {
    drawDebugCard(this, rawCard);
  }

  applyHiddenAction(player: Seat, name: string): void {
    applyHiddenDebugAction(this, player, name);
  }

  revealSecret(rawCard: unknown): void {
    if (this.waiting.kind !== "reveal") {
      throw new IllegalMoveError("there is no hidden secret to reveal");
    }
    const card = cardInt(rawCard);
    const index = this.hands[HUMAN].indexOf(card);
    if (index === -1) {
      throw new IllegalMoveError(`card ${card} is not in the remaining pool`);
    }
    this.hands[HUMAN].splice(index, 1);
    this.secrets[HUMAN] = card;
    this.secretPending = false;
    this.scoreRound();
  }

  applyAction(player: Seat, rawAction: unknown): void {
    applyDebugAction(this, player, rawAction);
  }

  applyChoice(player: Seat, rawChoice: unknown): void {
    applyDebugChoice(this, player, rawChoice);
  }

  finishTurn(): void {
    finishDebugTurn(this);
  }

  scoreRound(): void {
    scoreDebugRound(this);
  }
}
