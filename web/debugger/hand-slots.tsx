import { CARD_INFO, CardFace } from "../components/cards.tsx";
import type { Card, CardInfo } from "./types.ts";
import { SlotX } from "./ui.tsx";

const infoFor = (card: Card): CardInfo => {
  const info = CARD_INFO[card];
  if (!info) {
    throw new Error(`Nieznana karta: ${card}`);
  }
  return info;
};

const HandSlot = ({ card, onRemove }: { card: Card; onRemove: () => void }) => {
  const info = infoFor(card);
  return (
    <button
      type="button"
      className="relative inline-flex h-[56px] w-[44px] max-w-full items-center justify-center rounded-lg p-0 hover:ring-2 hover:ring-ink-red"
      title="Usuń kartę z ręki bota"
      aria-label={`Usuń: ${info.color} gejsza, ${info.item}, ${info.value} pkt`}
      onClick={onRemove}
    >
      <CardFace card={card} />
      <SlotX />
    </button>
  );
};

export const HandSlots = ({ hand, onRemove }: { hand: Card[]; onRemove: (index: number) => void }) => (
  <div className="mx-auto mt-1 mb-3 grid grid-cols-[repeat(6,44px)] justify-center gap-1.5 max-sm:grid-cols-6">
    {Array.from({ length: 6 }, (_, index) => {
      const card = hand[index];
      if (card === undefined) {
        return (
          <span
            key={index}
            className="inline-flex h-[56px] w-[44px] max-w-full items-center justify-center rounded-lg border border-dashed border-line bg-raised p-0"
            aria-hidden="true"
          />
        );
      }
      return (
        <HandSlot
          key={index}
          card={card}
          onRemove={() => {
            onRemove(index);
          }}
        />
      );
    })}
  </div>
);
