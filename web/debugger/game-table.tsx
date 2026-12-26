import type { ReactNode } from "react";

import { ACTIONS, ACTION_ORDER, CARD_INFO, CardFace, CardStack, cardName } from "../components/cards.tsx";
import { isActionName } from "./debugger-helpers.ts";
import type { ActionName, Card, CardInfo, PlayerSide, Seat, SessionSnapshot } from "./types.ts";

const OWNER_LABEL: Record<string, string> = { none: "Wolna gejsza", human: "Przeciwnik", bot: "Bot" };
const OWNER_KEYS: PlayerSide[] = ["human", "bot"];
const FAVOR_TOKENS = ["opp", "me"];
const SEAT_NAMES = { human: "Przeciwnik", bot: "Bot" };

const UsedActions = ({ side, used }: { side: PlayerSide; used: ActionName[] }) => {
  const player = side === "human" ? "opp" : "bot";
  return ACTION_ORDER.filter(isActionName).map((name, index) => {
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
};

const Stack = ({ card, count }: { card: Card; count: number }) => {
  if (count === 0) {
    return <span className="empty">—</span>;
  }
  return (
    <span className="stacked-pile" data-count={count}>
      {Array.from({ length: count }, (_, index) => (
        <span key={index} className="stacked-card">
          <CardFace card={card} tiny />
        </span>
      ))}
    </span>
  );
};

const GeishaFlag = ({ info, end = false }: { info: CardInfo; end?: boolean }) => (
  <span className={`flag${end ? " end" : ""}`} aria-hidden={end ? "true" : undefined}>
    <b>{info.value}</b>
    <i lang="zh-Hant">{info.flag}</i>
  </span>
);

const Board = ({ session }: { session: SessionSnapshot }) => (
  <div className="board">
    {CARD_INFO.map((info, g) => {
      const owner = session.marks[g] ?? -1;
      const ownerKey = OWNER_KEYS[owner] ?? "none";
      const favor = FAVOR_TOKENS[owner] ?? "none";
      const favorLabel = `Żeton przychylności: ${OWNER_LABEL[ownerKey]}`;
      return (
        <article key={g} className={`geisha-col card-${g}`}>
          <div className="geisha-stack opponent">
            <Stack card={g} count={session.public.human[g] ?? 0} />
          </div>
          <div className="geisha-card" data-favor={favor} aria-label={`${cardName(g)}, ${OWNER_LABEL[ownerKey]}`}>
            <GeishaFlag info={info} />
            <GeishaFlag info={info} end />
            <span className="favor-token" aria-label={favorLabel} title={favorLabel} />
          </div>
          <div className="geisha-stack bot">
            <Stack card={g} count={session.public.bot[g] ?? 0} />
          </div>
        </article>
      );
    })}
  </div>
);

const UnknownCards = ({ count }: { count: number }) => (
  <span className="card-stack">
    {Array.from({ length: count }, (_, index) => (
      <CardFace key={index} card={null} mini />
    ))}
  </span>
);

const SecretContent = ({ card, unknown }: { card: Card | null; unknown?: boolean }) => {
  if (card !== null && card !== undefined) {
    return <CardFace card={card} mini />;
  }
  if (unknown === true) {
    return <UnknownCards count={1} />;
  }
  return <span className="empty">—</span>;
};

const DiscardContent = ({ session, side }: { session: SessionSnapshot; side: PlayerSide }) => {
  if (session.discards[side].length) {
    return <CardStack cards={session.discards[side]} mini />;
  }
  if (side === "human" && session.unknown.trade_off > 0) {
    return <UnknownCards count={session.unknown.trade_off} />;
  }
  return <span className="empty">—</span>;
};

const cardCountLabel = (count: number) => {
  if (count === 1) {
    return "1 karta";
  }
  if (count >= 2 && count <= 4) {
    return `${count} karty`;
  }
  return `${count} kart`;
};

const Pile = ({
  label,
  count = "",
  extra = "",
  children,
}: {
  label: string;
  count?: string;
  extra?: string;
  children: ReactNode;
}) => (
  <div className={`pile${extra ? ` ${extra}` : ""}`}>
    <span className="pile-label">
      <span>{label}</span>
      {count ? <span className="pile-count">{count}</span> : null}
    </span>
    <div className="pile-value">{children}</div>
  </div>
);

const SeatIdentity = ({ side, session }: { side: PlayerSide; session: SessionSnapshot }) => {
  const seat: Seat = side === "human" ? 0 : 1;
  return (
    <div className="seat-identity">
      <span className="seat-name">{SEAT_NAMES[side]}</span>
      <div className="seat-identity-main">
        <div className="seat-score">
          <strong>{session.score[seat]}</strong>
          <span>pkt</span>
          <em>{session.geishas[seat]} gejsze</em>
        </div>
        <div className="tokens">
          <UsedActions side={side} used={session.used[side]} />
        </div>
      </div>
    </div>
  );
};

const HumanPiles = ({ session }: { session: SessionSnapshot }) => {
  const secretCount = session.secrets.human !== null || session.unknown.secret ? 1 : 0;
  const discardCount = session.discards.human.length || (session.unknown.trade_off > 0 ? 2 : 0);
  const handCount = session.hand_counts.human;
  return (
    <div className="piles">
      <Pile label="Sekret" count={`${secretCount}/1`} extra="secret-pile">
        <SecretContent card={session.secrets.human} unknown={session.unknown.secret} />
      </Pile>
      <Pile label="Odrzucone" count={`${discardCount}/2`} extra="discard-pile">
        <DiscardContent session={session} side="human" />
      </Pile>
      <Pile label="Ręka" count={cardCountLabel(handCount)} extra="hand-pile">
        {handCount ? <UnknownCards count={handCount} /> : <span className="empty">—</span>}
      </Pile>
    </div>
  );
};

const BotPiles = ({ session }: { session: SessionSnapshot }) => (
  <div className="piles">
    <Pile label="Sekret" extra="secret-pile">
      <SecretContent card={session.secrets.bot} />
    </Pile>
    <Pile label="Odrzucone" extra="discard-pile">
      <DiscardContent session={session} side="bot" />
    </Pile>
    <Pile label="Ręka bota" extra="hand-pile">
      <CardStack cards={session.hands.bot} mini />
    </Pile>
  </div>
);

const SeatZone = ({ side, session }: { side: PlayerSide; session: SessionSnapshot }) => {
  const seat: Seat = side === "human" ? 0 : 1;
  const active = session.active_player === seat ? " active" : "";
  return (
    <section className={`seat-zone ${side}${active}`} aria-label={SEAT_NAMES[side]}>
      <SeatIdentity side={side} session={session} />
      {side === "human" ? <HumanPiles session={session} /> : <BotPiles session={session} />}
    </section>
  );
};

export const TableScene = ({ session }: { session: SessionSnapshot }) => (
  <section className="table-scene">
    <SeatZone side="human" session={session} />
    <div className="board-row">
      <div className="board-wrap">
        <Board session={session} />
      </div>
    </div>
    <SeatZone side="bot" session={session} />
  </section>
);
