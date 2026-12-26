import { CardFace } from "../components/cards.jsx";

export function PoolCard({ card, badge, disabled, title, onClick }) {
  return (
    <button type="button" className="pool-card" disabled={disabled} title={title} onClick={onClick}>
      <CardFace card={card} />
      {badge ? <span className="pool-count">{badge}</span> : null}
    </button>
  );
}

export function RemoveSlots({ cards, slots, offset, onRemove }) {
  return Array.from({ length: slots }, (_, index) => {
    if (index >= cards.length) {
      return <span key={index} className="slot empty-slot" aria-hidden="true" />;
    }
    return (
      <button
        key={index}
        type="button"
        className="slot filled"
        title="Usuń kartę"
        onClick={() => onRemove(index + offset)}
      >
        <CardFace card={cards[index]} tiny />
        <span className="slot-x">×</span>
      </button>
    );
  });
}
