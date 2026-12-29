export const ACTION_NAMES = ["secret", "trade_off", "gift", "competition"] as const;
export type ActionName = (typeof ACTION_NAMES)[number];

export const GEISHA_VALUES = [2, 2, 2, 3, 3, 4, 5] as const;
export const CARD_COUNT = GEISHA_VALUES.length;

export type Seat = 0 | 1;

export const otherSeat = (seat: Seat): Seat => (seat === 0 ? 1 : 0);

export const seatOf = (value: number): Seat => {
  if (value !== 0 && value !== 1) {
    throw new Error(`invalid seat: ${value}`);
  }
  return value;
};

export interface SecretAction {
  action: "secret";
  card: number;
}

export interface TradeOffAction {
  action: "trade_off";
  cards: number[];
}

export interface GiftAction {
  action: "gift";
  cards: number[];
}

export interface CompetitionAction {
  action: "competition";
  groups: [number[], number[]];
}

export type Action = SecretAction | TradeOffAction | GiftAction | CompetitionAction;

export interface GiftOffer {
  kind: "gift";
  cards: number[];
}

export interface CompetitionOffer {
  kind: "competition";
  groups: [number[], number[]];
}

export type Offer = GiftOffer | CompetitionOffer;

export interface GiftPending {
  kind: "gift";
  cards: number[];
  active: Seat;
}

export interface CompetitionPending {
  kind: "competition";
  groups: [number[], number[]];
  active: Seat;
}

export type Pending = GiftPending | CompetitionPending;

export type Waiting = { kind: "action"; seat: Seat } | { kind: "choice"; seat: Seat };

export interface HistoryEntry {
  seat: number;
  action: ActionName;
  cards?: (number | null)[];
  groups?: [number[], number[]];
  choice?: number | null;
}

export interface PlayerView {
  player: number;
  round: number;
  turns_taken: number;
  first_player: number;
  active_player: number;
  geisha_values: number[];
  geisha_owner: number[];
  score: [number, number];
  hand: number[];
  drawn_card: number | null;
  secret: number | null;
  discards: number[];
  public: [number[], number[]];
  actions_used: [ActionName[], ActionName[]];
  actions_available: ActionName[];
  draw_pile_remaining: number;
  unseen_counts: number[];
  round_history: HistoryEntry[];
}

export type Move = { seat: number; action: Action } | { seat: number; choice: number };
