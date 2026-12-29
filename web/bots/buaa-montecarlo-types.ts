import type { Seat } from "../engine/types.ts";

export interface GiftPending {
  kind: "gift";
  actor: Seat;
  cards: number[];
}

export interface CompetitionPending {
  kind: "competition";
  actor: Seat;
  groups: [number[], number[]];
}

export type PendingOffer = GiftPending | CompetitionPending;

export interface BotState {
  me: Seat;
  opp: Seat;
  marks: number[];
  used: [boolean[], boolean[]];
  myHand: number[];
  myPublic: number[];
  oppPublic: number[];
  mySecret: number | null;
  myDiscards: number[];
  oppSecretUnknown: number;
  oppDiscardUnknown: number;
  pending: PendingOffer | null;
  oppHandSize: number;
  deckSize: number;
  unseen: number[];
  consistent: boolean;
}

export interface World {
  marks: number[];
  hands: [number[], number[]];
  regions: [number[], number[]];
  used: [boolean[], boolean[]];
  pending: PendingOffer | null;
  active: Seat;
  needsDraw: boolean;
  deck: number[];
}

export interface Candidate {
  code: number;
  key: string;
  sum: number;
  visits: number;
}

export interface HiddenUnknowns {
  secret: number;
  discard: number;
}
