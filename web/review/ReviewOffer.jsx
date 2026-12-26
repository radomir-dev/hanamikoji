import { CardFace } from "../components/cards.jsx";

function OfferCards({ list, cards }) {
  return (
    <span className="card-stack">
      {[...list]
        .toSorted((a, b) => a - b)
        .map((card, index) => (
          <CardFace key={index} card={card} cards={cards} />
        ))}
    </span>
  );
}

function GiftOffer({ offerer, pending, data }) {
  return (
    <div className="pending-offer">
      <strong>{offerer} oferuje Kompromis</strong>
      <OfferCards list={pending.cards} cards={data.cards} />
      <span className="muted">Drugi gracz wybiera 1 kartę.</span>
    </div>
  );
}

function CompetitionOffer({ offerer, pending, data }) {
  return (
    <div className="pending-offer">
      <strong>{offerer} oferuje Podwójny Podarunek</strong>
      {pending.groups.map((group, index) => (
        <span key={index}>
          {index > 0 ? <span className="muted">albo</span> : null}
          <span className="offer-group">
            <OfferCards list={group} cards={data.cards} />
          </span>
        </span>
      ))}
      <span className="muted">Drugi gracz wybiera zestaw.</span>
    </div>
  );
}

export function PendingOffer({ pending, data, names }) {
  if (!pending) {
    return null;
  }
  const offerer = names[pending.offerer] || pending.offerer;
  if (pending.kind === "gift") {
    return <GiftOffer offerer={offerer} pending={pending} data={data} />;
  }
  return <CompetitionOffer offerer={offerer} pending={pending} data={data} />;
}
