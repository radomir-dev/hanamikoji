import { Random } from "../engine/rng.ts";
import { otherSeat } from "../engine/types.ts";
import type { ActionName, HistoryEntry, PlayerView, Seat } from "../engine/types.ts";
import { IllegalMoveError, parseAction } from "../engine/validation.ts";
import { playerView } from "../engine/views.ts";
import { applyParsedAction, chosenCardsOf, resolveChoice, validateChoice } from "./play-moves.ts";
import { nextMeta, nextRound as advanceRound, recordOf, scoreRound, setupRound } from "./play-round.ts";
import type { PlayPending, PlayRoundRecord, PlayWaiting } from "./play-types.ts";

export const BOT: Seat = 0;
export const HUMAN: Seat = 1;

export class PlayGame {
  readonly seed: number;
  readonly maxRounds: number;
  round = 0;
  firstPlayer: Seat;
  readonly initialFirstPlayer: Seat;
  marks: number[] = Array.from({ length: 7 }, () => -1);
  turnsTaken = 0;
  winner: number | null = null;
  waiting: PlayWaiting;
  pending: PlayPending = null;
  pendingOffer: PlayPending = null;
  drawn: number | null = null;
  hands: [number[], number[]] = [[], []];
  removed = 0;
  drawPile: number[] = [];
  public: [number[], number[]] = [[], []];
  secrets: [number | null, number | null] = [null, null];
  discards: [number[], number[]] = [[], []];
  used: [Set<ActionName>, Set<ActionName>] = [new Set(), new Set()];
  history: HistoryEntry[] = [];
  historyArchive: HistoryEntry[][] = [];
  roundRecords: PlayRoundRecord[] = [];
  roundRecord: PlayRoundRecord | null = null;
  moveId = 0;
  started = performance.now();
  readonly rng: Random;

  constructor(seed: number, maxRounds = 100, firstPlayer: Seat = BOT) {
    this.seed = seed;
    this.maxRounds = maxRounds;
    this.initialFirstPlayer = firstPlayer;
    this.firstPlayer = firstPlayer;
    this.rng = new Random(seed);
    this.waiting = { kind: "round_end", seat: firstPlayer };
    this.setupRound();
  }

  activePlayer(): Seat {
    return this.turnsTaken % 2 === 0 ? this.firstPlayer : otherSeat(this.firstPlayer);
  }

  score(player: number): number {
    let total = 0;
    for (const [geisha, value] of [2, 2, 2, 3, 3, 4, 5].entries()) {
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

  record(): PlayRoundRecord {
    return recordOf(this);
  }

  nextMeta(): [number, number] {
    return nextMeta(this);
  }

  setupRound(): void {
    setupRound(this);
  }

  appendDraw(active: number, drawn: number): void {
    const record = this.roundRecord;
    if (this.turnsTaken === 0 || record === null) {
      return;
    }
    record.deal.later_draws.push(drawn);
    const [moveId, time] = this.nextMeta();
    record.events.push({ kind: "draw", actor: active === 0 ? "bot" : "human", card: drawn, move_id: moveId, time });
  }

  drawAndWait(): void {
    const active = this.activePlayer();
    const card = this.drawPile.pop();
    if (card === undefined) {
      throw new IllegalMoveError("draw pile is empty");
    }
    this.hands[active].push(card);
    this.hands[active] = this.hands[active].toSorted((a, b) => a - b);
    this.drawn = card;
    this.waiting = { kind: "action", seat: active };
    this.appendDraw(active, card);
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
    scoreRound(this);
  }

  nextRound(): void {
    advanceRound(this);
  }

  applyAction(player: Seat, rawAction: unknown): void {
    if (this.waiting.kind !== "action" || this.waiting.seat !== player) {
      throw new IllegalMoveError(`player ${player} is not choosing an action`);
    }
    const action = parseAction(rawAction);
    if (this.used[player].has(action.action)) {
      throw new IllegalMoveError(`action already used: ${action.action}`);
    }
    const [moveId, time] = this.nextMeta();
    this.record().events.push({ kind: "action", actor: player === 0 ? "bot" : "human", action, move_id: moveId, time });
    applyParsedAction(this, player, action);
  }

  applyChoice(player: Seat, rawChoice: unknown): void {
    const choice = validateChoice(this, player, rawChoice);
    const chosen = chosenCardsOf(this.pendingOffer, choice);
    const [moveId, time] = this.nextMeta();
    this.record().events.push({
      kind: "response",
      actor: player === 0 ? "bot" : "human",
      choice,
      chosen_cards: chosen,
      move_id: moveId,
      time,
    });
    resolveChoice(this, player, choice);
  }
}
