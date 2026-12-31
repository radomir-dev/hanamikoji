import type { ActionName, PlayOffer } from "./types.ts";

export type CardZone =
  | "human-hand"
  | "bot-hand"
  | "human-played"
  | "bot-played"
  | "offer"
  | "public-top"
  | "public-bottom";

export interface CardPiece {
  id: string;
  kind: "card";
  value: number | null;
  faceUp: boolean;
  zone: CardZone;
  slot?: number;
  geisha?: number;
  action?: ActionName;
  stackIndex?: number;
  selected?: boolean;
}

export interface TilePiece {
  id: string;
  kind: "tile";
  action: ActionName;
  owner: "human" | "bot";
  faceUp: boolean;
  target: string;
}

export interface OfferRef {
  offer: PlayOffer;
  ids: string[];
  seat: 0 | 1;
  action: "gift" | "competition";
}
