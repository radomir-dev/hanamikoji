import { CardFace, CardStack, cardName } from "../components/cards.jsx";
import { PendingOffer } from "./ReviewOffer.jsx";

export { PendingOffer } from "./ReviewOffer.jsx";
function geishaFlag(info, g, end = false) {
  const flag = info.flag || "";
  return (
    <span className={`flag${end ? " end" : ""}`} aria-hidden={end ? "true" : undefined}>
      <b>{info.value}</b>
      <i lang="zh-Hant">{flag}</i>
    </span>
  );
}

function PublicStack({ count, card, cards }) {
  if (!count) {
    return <span className="empty">—</span>;
  }
  return (
    <span className="public-pile" data-count={count}>
      {Array.from({ length: count }, (_, index) => (
        <CardFace key={index} card={card} cards={cards} tiny />
      ))}
      <span className="pile-count">{count}</span>
    </span>
  );
}

function SidePiles({ projected, data }) {
  return (
    <div className="side-piles">
      <aside className="side-pile">
        <span className="pile-label">Talia</span>
        <span className="pile-value">{projected.deckRemaining}</span>
        <span className="muted">kart</span>
      </aside>
      <aside className="side-pile">
        <span className="pile-label">Pudełko</span>
        {projected.truth ? (
          <CardFace card={projected.removed} cards={data.cards} tiny />
        ) : (
          <span className="unknown-pill">?</span>
        )}
      </aside>
    </div>
  );
}

function GeishaSlot({ info, g, board }) {
  const { projected, data, heroSeat, opponentSeat, heroName, oppName, names } = board;
  const owner = projected.marks[g];
  const ownerName = owner === 0 || owner === 1 ? names[data.players[owner].id] : "wolna gejsza";
  const favor = owner === heroSeat ? "me" : owner === opponentSeat ? "opp" : "none";
  const favorLabel = `Żeton przychylności: ${ownerName}`;
  return (
    <article className={`geisha card-${g}`}>
      <div className="public-stack top" title={`Karty gracza ${oppName}`}>
        <PublicStack count={projected.public[opponentSeat][g]} card={g} cards={data.cards} />
      </div>
      <div className="geisha-card" data-favor={favor} aria-label={`${cardName(g, data.cards)}, ${ownerName}`}>
        {geishaFlag(info, g)}
        {geishaFlag(info, g, true)}
        <span className="favor-token" role="img" aria-label={favorLabel} title={favorLabel} />
      </div>
      <div className="public-stack bottom" title={`Karty gracza ${heroName}`}>
        <PublicStack count={projected.public[heroSeat][g]} card={g} cards={data.cards} />
      </div>
    </article>
  );
}

function Board({ projected, data, heroSeat, opponentSeat, names }) {
  const heroName = names[data.players[heroSeat].id];
  const oppName = names[data.players[opponentSeat].id];
  const board = { projected, data, heroSeat, opponentSeat, heroName, oppName, names };
  return (
    <div className="board-row">
      <div className="board">
        {data.cards.map((info, g) => (
          <GeishaSlot key={g} info={info} g={g} board={board} />
        ))}
      </div>
      <SidePiles projected={projected} data={data} />
    </div>
  );
}

function secretValue(value, cards) {
  if (value === "?") {
    return <span className="unknown-pill">nieznany</span>;
  }
  if (value === null || value === undefined) {
    return <span className="empty">—</span>;
  }
  return <CardFace card={value} cards={cards} mini />;
}

function usedTiles(used, actions, player) {
  return actions.map((action, index) => {
    const done = used.includes(action.key);
    const tileAction = action.key === "trade_off" ? "discard" : action.key;
    return (
      <span
        key={action.key}
        className="tile"
        data-action={tileAction}
        data-player={player}
        data-used={done}
        role="img"
        aria-label={action.label}
        title={action.label}
      >
        <b>{index + 1}</b>
      </span>
    );
  });
}

function handContent(own, data) {
  if (own.seenHand) {
    return <CardStack cards={own.hand} cardsInfo={data.cards} />;
  }
  return <span className="unknown-pill">{own.handCount} kart</span>;
}

function discardsContent(own, data) {
  if (own.seenDiscards) {
    return <CardStack cards={own.discards} cardsInfo={data.cards} />;
  }
  if (own.hiddenDiscards) {
    return <span className="unknown-pill">{own.hiddenDiscards} nieznane karty</span>;
  }
  return <span className="empty">—</span>;
}

function SeatIdentity({ player, seatIndex, projected, data, own }) {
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
}

function SeatPiles({ own, data }) {
  return (
    <div className="piles">
      <div className="pile">
        <span className="pile-label">
          Ręka <span className="pile-count">{own.handCount}</span>
        </span>
        <div className="pile-value">{handContent(own, data)}</div>
      </div>
      <div className="pile">
        <span className="pile-label">Sekret</span>
        <div className="pile-value">{secretValue(own.secret, data.cards)}</div>
      </div>
      <div className="pile">
        <span className="pile-label">Odrzucone</span>
        <div className="pile-value">{discardsContent(own, data)}</div>
      </div>
    </div>
  );
}

function Seat({ seatIndex, projected, data, active }) {
  const player = data.players[seatIndex];
  const own = projected.seat(seatIndex);
  return (
    <section className={`seat-zone${active ? " active" : ""}`}>
      <SeatIdentity player={player} seatIndex={seatIndex} projected={projected} data={data} own={own} />
      <SeatPiles own={own} data={data} />
    </section>
  );
}

export function TableScene({ projected, data, heroSeat, opponentSeat, names, activeSeat }) {
  return (
    <section className="table-scene">
      <Seat seatIndex={opponentSeat} projected={projected} data={data} active={activeSeat === opponentSeat} />
      <div className="table-middle">
        <PendingOffer pending={projected.pending} data={data} names={names} />
        <Board projected={projected} data={data} heroSeat={heroSeat} opponentSeat={opponentSeat} names={names} />
      </div>
      <Seat seatIndex={heroSeat} projected={projected} data={data} active={activeSeat === heroSeat} />
    </section>
  );
}
