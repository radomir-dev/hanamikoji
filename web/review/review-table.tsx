import { useT } from "@/lib/i18n/use-t.ts";
import type { Translate } from "@/lib/i18n/use-t.ts";

import { TableScene } from "../components/game-table/table.tsx";
import type { PileContent, TableSeat } from "../components/game-table/types.ts";
import type { Projection, ReviewData, SeatProjection } from "./types.ts";

const cardsPile = (cards: readonly number[]): PileContent =>
  cards.length ? { kind: "cards", cards } : { kind: "empty" };

const unknownPile = (count: number): PileContent => (count > 0 ? { kind: "unknown", count } : { kind: "empty" });

const secretPile = (own: SeatProjection): PileContent => {
  if (own.secret === "?") {
    return { kind: "unknown", count: 1 };
  }
  if (own.secret === null || own.secret === undefined) {
    return { kind: "empty" };
  }
  return { kind: "cards", cards: [own.secret] };
};

const discardsPile = (own: SeatProjection): PileContent => {
  if (own.seenDiscards) {
    return cardsPile(own.discards);
  }
  return unknownPile(own.hiddenDiscards);
};

const handPile = (own: SeatProjection): PileContent => {
  if (own.seenHand) {
    return cardsPile(own.hand ?? []);
  }
  return unknownPile(own.handCount);
};

const starterSeat = (data: ReviewData): number =>
  data.players.findIndex((player) => player.id === data.rounds[0]?.first_player);

interface SeatViewArgs {
  data: ReviewData;
  projected: Projection;
  seatIndex: number;
  activeSeat: number;
  t: Translate;
}

const seatView = ({ data, projected, seatIndex, activeSeat, t }: SeatViewArgs): TableSeat => {
  const player = data.players[seatIndex];
  const own = projected.seat(seatIndex);
  return {
    seat: seatIndex,
    starter: seatIndex === starterSeat(data),
    name: player ? player.name : t("review.table.playerFallback", { n: seatIndex + 1 }),
    botName: player?.name,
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
}) => {
  const t = useT();
  return (
    <TableScene
      top={seatView({ data, projected, seatIndex: opponentSeat, activeSeat, t })}
      bottom={seatView({ data, projected, seatIndex: heroSeat, activeSeat, t })}
      marks={projected.marks}
      publicTop={projected.public[opponentSeat] ?? []}
      publicBottom={projected.public[heroSeat] ?? []}
    />
  );
};
