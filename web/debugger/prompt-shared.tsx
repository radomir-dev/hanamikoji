import { CardFace } from "../components/cards.tsx";
import type { Card } from "./types.ts";

export const PoolCard = ({
  card,
  badge,
  disabled,
  title,
  onClick,
}: {
  card: Card;
  badge?: string;
  disabled?: boolean;
  title: string;
  onClick: () => void;
}) => (
  <button type="button" className="pool-card" disabled={disabled} title={title} onClick={onClick}>
    <CardFace card={card} />
    {badge !== undefined && badge !== "" ? <span className="pool-count">{badge}</span> : null}
  </button>
);

const FilledSlot = ({ card, index, onRemove }: { card: Card; index: number; onRemove: (index: number) => void }) => (
  <button
    type="button"
    className="slot filled"
    title="Usuń kartę"
    onClick={() => {
      onRemove(index);
    }}
  >
    <CardFace card={card} tiny />
    <span className="slot-x">×</span>
  </button>
);

export const RemoveSlots = ({
  cards,
  slots,
  offset,
  onRemove,
}: {
  cards: Card[];
  slots: number;
  offset: number;
  onRemove: (index: number) => void;
}) =>
  Array.from({ length: slots }, (_, index) => {
    const card = cards[index];
    if (card === undefined) {
      return <span key={index} className="slot empty-slot" aria-hidden="true" />;
    }
    return <FilledSlot key={index} card={card} index={index + offset} onRemove={onRemove} />;
  });
