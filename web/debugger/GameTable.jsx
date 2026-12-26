import { ACTIONS, ACTION_ORDER, CARD_INFO, CardFace, CardStack, cardName } from "../components/cards.jsx";

const OWNER_LABEL = { none: "Wolna gejsza", human: "Przeciwnik", bot: "Bot" };
const SEAT_NAMES = { human: "Przeciwnik", bot: "Bot" };

function UsedActions({ side, used }) {
  const player = side === "human" ? "opp" : "bot";
  return ACTION_ORDER.map((name, index) => {
    const done = used.includes(name);
    const tileAction = name === "trade_off" ? "discard" : name;
    const label = ACTIONS[name].label;
    return (
      <span
        key={name}
        className="tile"
        data-action={tileAction}
        data-player={player}
        data-used={done}
        role="img"
        aria-label={label}
        title={label}
      >
        <b>{index + 1}</b>
      </span>
    );
  });
}

function Stack({ card, count }) {
  if (count === 0) return <span className="empty">—</span>;
  return (
    <span className="stacked-pile" data-count={count}>
      {Array.from({ length: count }, (_, index) => (
        <span key={index} className="stacked-card">
          <CardFace card={card} tiny />
        </span>
      ))}
    </span>
  );
}

function GeishaFlag({ info, end = false }) {
  return (
    <span className={`flag${end ? " end" : ""}`} aria-hidden={end ? "true" : undefined}>
      <b>{info.value}</b>
      <i lang="zh-Hant">{info.flag}</i>
    </span>
  );
}

function Board({ session }) {
  return (
    <div className="board">
      {CARD_INFO.map((info, g) => {
        const owner = session.marks[g];
        const ownerKey = owner === 0 ? "human" : owner === 1 ? "bot" : "none";
        const favor = owner === 0 ? "opp" : owner === 1 ? "me" : "none";
        const favorLabel = `Żeton przychylności: ${OWNER_LABEL[ownerKey]}`;
        return (
          <article key={g} className={`geisha-col card-${g}`}>
            <div className="geisha-stack opponent">
              <Stack card={g} count={session.public.human[g]} />
            </div>
            <div className="geisha-card" data-favor={favor} aria-label={`${cardName(g)}, ${OWNER_LABEL[ownerKey]}`}>
              <GeishaFlag info={info} />
              <GeishaFlag info={info} end />
              <span className="favor-token" role="img" aria-label={favorLabel} title={favorLabel} />
            </div>
            <div className="geisha-stack bot">
              <Stack card={g} count={session.public.bot[g]} />
            </div>
          </article>
        );
      })}
    </div>
  );
}

function UnknownCards({ count }) {
  return (
    <span className="card-stack">
      {Array.from({ length: count }, (_, index) => (
        <CardFace key={index} card={null} mini />
      ))}
    </span>
  );
}

function SecretContent({ card, unknown }) {
  if (card !== null && card !== undefined) return <CardFace card={card} mini />;
  if (unknown) return <UnknownCards count={1} />;
  return <span className="empty">—</span>;
}

function DiscardContent({ session, side }) {
  if (session.discards[side].length) return <CardStack cards={session.discards[side]} mini />;
  if (side === "human" && session.unknown.trade_off > 0) return <UnknownCards count={session.unknown.trade_off} />;
  return <span className="empty">—</span>;
}

function cardCountLabel(count) {
  if (count === 1) return "1 karta";
  if (count >= 2 && count <= 4) return `${count} karty`;
  return `${count} kart`;
}

function Pile({ label, count = "", extra = "", children }) {
  return (
    <div className={`pile${extra ? ` ${extra}` : ""}`}>
      <span className="pile-label">
        <span>{label}</span>
        {count ? <span className="pile-count">{count}</span> : null}
      </span>
      <div className="pile-value">{children}</div>
    </div>
  );
}

function SeatZone({ side, session }) {
  const seat = side === "human" ? 0 : 1;
  const name = SEAT_NAMES[side];
  const active = session.active_player === seat ? " active" : "";
  if (side === "human") {
    const secretCount = session.secrets.human !== null || session.unknown.secret ? 1 : 0;
    const discardCount = session.discards.human.length || (session.unknown.trade_off > 0 ? 2 : 0);
    return (
      <section className={`seat-zone ${side}${active}`} aria-label={name}>
        <div className="seat-identity">
          <span className="seat-name">{name}</span>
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
        <div className="piles">
          <Pile label="Sekret" count={`${secretCount}/1`} extra="secret-pile">
            <SecretContent card={session.secrets.human} unknown={session.unknown.secret} />
          </Pile>
          <Pile label="Odrzucone" count={`${discardCount}/2`} extra="discard-pile">
            <DiscardContent session={session} side="human" />
          </Pile>
          <Pile label="Ręka" count={cardCountLabel(session.hand_counts.human)} extra="hand-pile">
            {session.hand_counts.human ? (
              <UnknownCards count={session.hand_counts.human} />
            ) : (
              <span className="empty">—</span>
            )}
          </Pile>
        </div>
      </section>
    );
  }
  return (
    <section className={`seat-zone ${side}${active}`} aria-label={name}>
      <div className="seat-identity">
        <span className="seat-name">{name}</span>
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
    </section>
  );
}

export function TableScene({ session }) {
  return (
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
}
