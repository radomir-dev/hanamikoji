export type PileSize = "mini" | "tiny";

export type PileContent =
  | { kind: "empty" }
  | { kind: "cards"; cards: readonly number[]; size: PileSize }
  | { kind: "unknown"; count: number };

export interface SeatPiles {
  secret: PileContent;
  discards: PileContent;
  hand: PileContent;
}

export interface TableSeat {
  seat: number;
  name: string;
  score: number;
  geishas: number;
  used: readonly string[];
  active: boolean;
  piles: SeatPiles;
}

export interface TableSceneProps {
  top: TableSeat;
  bottom: TableSeat;
  marks: readonly number[];
  publicTop: readonly number[];
  publicBottom: readonly number[];
}
