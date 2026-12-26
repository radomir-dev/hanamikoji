import { cn } from "@/lib/utils";

import { CardFace, CardStack } from "../components/cards.tsx";
import type { CardInfo } from "../components/cards.tsx";
import { EMPTY, PILE_COUNT, PILE_LABEL, PILE_VALUE, UNKNOWN_PILL } from "./classes.ts";
import { Board } from "./review-geishas.tsx";
import { PendingOffer } from "./review-offer.tsx";
import type { Player, Projection, ReviewActionInfo, ReviewData, SeatProjection } from "./types.ts";

export { PendingOffer } from "./review-offer.tsx";

const PILES = "flex min-w-0 flex-[2_1_380px] flex-wrap gap-2 max-[620px]:basis-full";
const PILE = "min-w-0 flex-[1_1_110px] rounded-[9px] bg-raised px-2 py-1.5";
const SEAT_ZONE = "flex flex-wrap items-center gap-x-3.5 gap-y-2.5 rounded-[13px] border bg-surface px-3 py-2.5";

const secretValue = (value: number | "?" | null | undefined, cards: readonly CardInfo[]) => {
  if (value === "?") {
    return <span className={UNKNOWN_PILL}>nieznany</span>;
  }
  if (value === null || value === undefined) {
    return <span className={EMPTY}>—</span>;
  }
  return <CardFace card={value} cards={cards} size="sm" />;
};

const usedTiles = (used: string[], actions: ReviewActionInfo[], player: string) =>
  actions.map((action, index) => {
    const done = used.includes(action.key);
    const tileAction = action.key === "trade_off" ? "discard" : action.key;
    return (
      <span
        key={action.key}
        className="tile"
        data-action={tileAction}
        data-player={player}
        data-used={done}
        aria-label={action.label}
        title={action.label}
      >
        <b>{index + 1}</b>
      </span>
    );
  });

const handContent = (own: SeatProjection) => {
  if (own.seenHand) {
    return <CardStack cards={own.hand ?? []} />;
  }
  return <span className={UNKNOWN_PILL}>{own.handCount} kart</span>;
};

const discardsContent = (own: SeatProjection) => {
  if (own.seenDiscards) {
    return <CardStack cards={own.discards} />;
  }
  if (own.hiddenDiscards) {
    return <span className={UNKNOWN_PILL}>{own.hiddenDiscards} nieznane karty</span>;
  }
  return <span className={EMPTY}>—</span>;
};

const SeatIdentity = ({
  player,
  seatIndex,
  projected,
  data,
  own,
}: {
  player: Player;
  seatIndex: number;
  projected: Projection;
  data: ReviewData;
  own: SeatProjection;
}) => {
  const tilePlayer = player.id === data.hero ? "hero" : "opp";
  return (
    <div className="min-w-0 flex-[1_1_160px]">
      <span className="block font-serif text-lg font-semibold">{player.name}</span>
      <div className="mt-0.5 mb-1.5 flex items-baseline gap-1">
        <strong className="font-serif text-[25px] leading-none">{projected.score[seatIndex]}</strong>
        <span className="text-[11px] text-text-2">pkt</span>
        <em className="ml-[5px] text-[11.5px] text-text-2 not-italic">{projected.geishas[seatIndex]} gejsze</em>
      </div>
      <div className="tokens flex flex-wrap gap-[5px]">{usedTiles(own.used, data.actions, tilePlayer)}</div>
    </div>
  );
};

const SeatPiles = ({ own, data }: { own: SeatProjection; data: ReviewData }) => (
  <div className={PILES}>
    <div className={PILE}>
      <span className={PILE_LABEL}>
        Ręka <span className={PILE_COUNT}>{own.handCount}</span>
      </span>
      <div className={PILE_VALUE}>{handContent(own)}</div>
    </div>
    <div className={PILE}>
      <span className={PILE_LABEL}>Sekret</span>
      <div className={PILE_VALUE}>{secretValue(own.secret, data.cards)}</div>
    </div>
    <div className={PILE}>
      <span className={PILE_LABEL}>Odrzucone</span>
      <div className={PILE_VALUE}>{discardsContent(own)}</div>
    </div>
  </div>
);

const Seat = ({
  seatIndex,
  projected,
  data,
  active,
}: {
  seatIndex: number;
  projected: Projection;
  data: ReviewData;
  active: boolean;
}) => {
  const player = data.players[seatIndex];
  if (!player) {
    return null;
  }
  const own = projected.seat(seatIndex);
  return (
    <section className={cn(SEAT_ZONE, active ? "border-primary ring-2 ring-primary/35" : "border-line")}>
      <SeatIdentity player={player} seatIndex={seatIndex} projected={projected} data={data} own={own} />
      <SeatPiles own={own} data={data} />
    </section>
  );
};

export const TableScene = ({
  projected,
  data,
  heroSeat,
  opponentSeat,
  names,
  activeSeat,
}: {
  projected: Projection;
  data: ReviewData;
  heroSeat: number;
  opponentSeat: number;
  names: Record<string, string>;
  activeSeat: number;
}) => (
  <section className="table-scene flex flex-col gap-2.5 rounded-2xl border border-line bg-surface p-3.5 shadow-card">
    <Seat seatIndex={opponentSeat} projected={projected} data={data} active={activeSeat === opponentSeat} />
    <div className="flex flex-col gap-2.5 rounded-xl border border-line bg-raised p-3">
      <div className="min-h-[86px]">
        <PendingOffer pending={projected.pending} data={data} names={names} />
      </div>
      <Board projected={projected} data={data} heroSeat={heroSeat} opponentSeat={opponentSeat} names={names} />
    </div>
    <Seat seatIndex={heroSeat} projected={projected} data={data} active={activeSeat === heroSeat} />
  </section>
);
