import { TableScene } from "../components/game-table/table.tsx";
import type { PileContent, TableSeat } from "../components/game-table/types.ts";
import type { Projection, ReviewData, SeatProjection } from "./types.ts";

const cardsPile = (cards: readonly number[], size: "mini" | "tiny"): PileContent =>
  cards.length ? { kind: "cards", cards, size } : { kind: "empty" };

const unknownPile = (count: number): PileContent => (count > 0 ? { kind: "unknown", count } : { kind: "empty" });

const secretPile = (own: SeatProjection): PileContent => {
  if (own.secret === "?") {
    return { kind: "unknown", count: 1 };
  }
  if (own.secret === null || own.secret === undefined) {
    return { kind: "empty" };
  }
  return { kind: "cards", cards: [own.secret], size: "mini" };
};

const discardsPile = (own: SeatProjection): PileContent => {
  if (own.seenDiscards) {
    return cardsPile(own.discards, "tiny");
  }
  return unknownPile(own.hiddenDiscards);
};

const handPile = (own: SeatProjection): PileContent => {
  if (own.seenHand) {
    return cardsPile(own.hand ?? [], "tiny");
  }
  return unknownPile(own.handCount);
};

const seatView = (data: ReviewData, projected: Projection, seatIndex: number, activeSeat: number): TableSeat => {
  const player = data.players[seatIndex];
  const own = projected.seat(seatIndex);
  return {
    seat: seatIndex,
    name: player ? player.name : `Gracz ${seatIndex + 1}`,
    score: projected.score[seatIndex] ?? 0,
    geishas: projected.geishas[seatIndex] ?? 0,
    used: own.used,
    active: activeSeat === seatIndex,
    piles: {
      secret: secretPile(own),
      discards: discardsPile(own),
      hand: handPile(own),
    },
  };
};

export const ReviewTable = ({
  projected,
  data,
  heroSeat,
  opponentSeat,
  activeSeat,
}: {
  projected: Projection;
  data: ReviewData;
  heroSeat: number;
  opponentSeat: number;
  activeSeat: number;
}) => (
  <TableScene
    top={seatView(data, projected, opponentSeat, activeSeat)}
    bottom={seatView(data, projected, heroSeat, activeSeat)}
    marks={projected.marks}
    publicTop={projected.public[opponentSeat] ?? []}
    publicBottom={projected.public[heroSeat] ?? []}
  />
);
