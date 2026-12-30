import type { Action, Seat } from "../engine/types.ts";

export interface PlayEvent {
  kind: string;
  actor?: string;
  action?: Action;
  choice?: number;
  chosen_cards?: number[];
  card?: number;
  move_id?: number;
  time?: number;
  favor_checks?: unknown[];
}

export interface PlayDeal {
  first_player: number;
  first_hand: number[];
  second_hand: number[];
  start_draw: number;
  later_draws: number[];
  removed: number;
}

export interface PlayRoundRecord {
  number: number;
  deal: PlayDeal;
  events: PlayEvent[];
}

export interface PlayWaiting {
  kind: "action" | "choice" | "round_end";
  seat: Seat;
}

export type PlayPending =
  | { kind: "gift"; cards: number[]; active: Seat }
  | { kind: "competition"; groups: [number[], number[]]; active: Seat }
  | null;
