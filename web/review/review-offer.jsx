import { CardFace } from "../components/cards.jsx";

const OfferCards = ({ list, cards }) => (
  <span className="card-stack">
    {[...list]
      .toSorted((a, b) => a - b)
      .map((card, index) => (
        <CardFace key={index} card={card} cards={cards} />
      ))}
  </span>
);

const GiftOffer = ({ offerer, pending, data }) => (
  <div className="pending-offer">
    <strong>{offerer} oferuje Kompromis</strong>
    <OfferCards list={pending.cards} cards={data.cards} />
    <span className="muted">Drugi gracz wybiera 1 kartę.</span>
  </div>
);

const CompetitionOffer = ({ offerer, pending, data }) => (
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

export const PendingOffer = ({ pending, data, names }) => {
  if (!pending) {
    return null;
  }
  const offerer = names[pending.offerer] || pending.offerer;
  if (pending.kind === "gift") {
    return <GiftOffer offerer={offerer} pending={pending} data={data} />;
  }
  return <CompetitionOffer offerer={offerer} pending={pending} data={data} />;
};
