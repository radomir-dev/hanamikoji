import { CardFace, CardStack } from "../components/cards.tsx";
import type { CardInfo } from "../components/cards.tsx";
import { Board } from "./review-geishas.tsx";
import { PendingOffer } from "./review-offer.tsx";
import type { Player, Projection, ReviewActionInfo, ReviewData, SeatProjection } from "./types.ts";

export { PendingOffer } from "./review-offer.tsx";

const secretValue = (value: number | "?" | null | undefined, cards: readonly CardInfo[]) => {
  if (value === "?") {
    return <span className="unknown-pill">nieznany</span>;
  }
  if (value === null || value === undefined) {
    return <span className="empty">—</span>;
  }
  return <CardFace card={value} cards={cards} mini />;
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
  return <span className="unknown-pill">{own.handCount} kart</span>;
};

const discardsContent = (own: SeatProjection) => {
  if (own.seenDiscards) {
    return <CardStack cards={own.discards} />;
  }
  if (own.hiddenDiscards) {
    return <span className="unknown-pill">{own.hiddenDiscards} nieznane karty</span>;
  }
  return <span className="empty">—</span>;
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
    <div className="seat-identity">
      <span className="seat-name">{player.name}</span>
      <div className="seat-score">
        <strong>{projected.score[seatIndex]}</strong>
        <span>pkt</span>
        <em>{projected.geishas[seatIndex]} gejsze</em>
      </div>
      <div className="tokens">{usedTiles(own.used, data.actions, tilePlayer)}</div>
    </div>
  );
};

const SeatPiles = ({ own, data }: { own: SeatProjection; data: ReviewData }) => (
  <div className="piles">
    <div className="pile">
      <span className="pile-label">
        Ręka <span className="pile-count">{own.handCount}</span>
      </span>
      <div className="pile-value">{handContent(own)}</div>
    </div>
    <div className="pile">
      <span className="pile-label">Sekret</span>
      <div className="pile-value">{secretValue(own.secret, data.cards)}</div>
    </div>
    <div className="pile">
      <span className="pile-label">Odrzucone</span>
      <div className="pile-value">{discardsContent(own)}</div>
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
    <section className={`seat-zone${active ? " active" : ""}`}>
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
  <section className="table-scene">
    <Seat seatIndex={opponentSeat} projected={projected} data={data} active={activeSeat === opponentSeat} />
    <div className="table-middle">
      <div className="pending-slot">
        <PendingOffer pending={projected.pending} data={data} names={names} />
      </div>
      <Board projected={projected} data={data} heroSeat={heroSeat} opponentSeat={opponentSeat} names={names} />
    </div>
    <Seat seatIndex={heroSeat} projected={projected} data={data} active={activeSeat === heroSeat} />
  </section>
);
