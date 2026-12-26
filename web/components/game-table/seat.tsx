import type { ReactNode } from "react";

import { ACTION_ORDER, ACTIONS, CardFace } from "../cards.tsx";
import type { PileContent, SeatPiles as SeatPilesModel, TableSeat } from "./types.ts";

const UsedActions = ({ used, player }: { used: readonly string[]; player: "opp" | "hero" }) =>
  ACTION_ORDER.map((name, index) => {
    const done = used.includes(name);
    const tileAction = name === "trade_off" ? "discard" : name;
    const { label } = ACTIONS[name];
    return (
      <span
        key={name}
        className="tile"
        data-action={tileAction}
        data-player={player}
        data-used={done}
        aria-label={label}
        title={label}
      >
        <b>{index + 1}</b>
      </span>
    );
  });

const Cards = ({ cards, size }: { cards: readonly number[]; size: "mini" | "tiny" }) => (
  <span className="card-stack">
    {cards
      .toSorted((a, b) => a - b)
      .map((card, index) => (
        <CardFace key={index} card={card} tiny={size === "tiny"} mini={size === "mini"} />
      ))}
  </span>
);

const Unknown = ({ count }: { count: number }) => (
  <span className="card-stack">
    {Array.from({ length: count }, (_, index) => (
      <CardFace key={index} card={null} mini />
    ))}
  </span>
);

const PileBody = ({ content }: { content: PileContent }) => {
  if (content.kind === "empty") {
    return <span className="empty">—</span>;
  }
  if (content.kind === "unknown") {
    return <Unknown count={content.count} />;
  }
  return <Cards cards={content.cards} size={content.size} />;
};

const pileCount = (content: PileContent): number => {
  if (content.kind === "cards") {
    return content.cards.length;
  }
  if (content.kind === "unknown") {
    return content.count;
  }
  return 0;
};

const Pile = ({
  label,
  count,
  extra,
  children,
}: {
  label: string;
  count: string;
  extra: string;
  children: ReactNode;
}) => (
  <div className={`pile ${extra}`}>
    <span className="pile-label">
      <span>{label}</span>
      <span className="pile-count">{count}</span>
    </span>
    <div className="pile-value">{children}</div>
  </div>
);

const SeatPiles = ({ piles }: { piles: SeatPilesModel }) => (
  <div className="piles">
    <Pile label="Sekret" count={`${pileCount(piles.secret)}/1`} extra="secret-pile">
      <PileBody content={piles.secret} />
    </Pile>
    <Pile label="Odrzucone" count={`${pileCount(piles.discards)}/2`} extra="discard-pile">
      <PileBody content={piles.discards} />
    </Pile>
    <Pile label="Ręka" count={`${pileCount(piles.hand)}`} extra="hand-pile">
      <PileBody content={piles.hand} />
    </Pile>
  </div>
);

const SeatIdentity = ({ seat, player }: { seat: TableSeat; player: "opp" | "hero" }) => (
  <div className="seat-identity">
    <span className="seat-name">{seat.name}</span>
    <div className="seat-identity-main">
      <div className="seat-score">
        <strong>{seat.score}</strong>
        <span>pkt</span>
        <em>{seat.geishas} gejsze</em>
      </div>
      <div className="tokens">
        <UsedActions used={seat.used} player={player} />
      </div>
    </div>
  </div>
);

export const SeatZone = ({ seat, position }: { seat: TableSeat; position: "top" | "bottom" }) => {
  const player = position === "top" ? "opp" : "hero";
  const active = seat.active ? " active" : "";
  return (
    <section className={`seat-zone ${position}${active}`} aria-label={seat.name}>
      <SeatIdentity seat={seat} player={player} />
      <SeatPiles piles={seat.piles} />
    </section>
  );
};
