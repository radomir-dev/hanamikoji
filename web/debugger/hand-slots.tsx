import { translateCurrent, useT } from "@/lib/i18n/use-t.ts";

import { CARD_INFO, CardFace } from "../components/cards.tsx";
import type { CardInfo } from "../components/cards.tsx";
import type { Card } from "./types.ts";
import { SlotX } from "./ui.tsx";

const infoFor = (card: Card): CardInfo => {
  const info = CARD_INFO[card];
  if (!info) {
    throw new Error(translateCurrent("debugger.card.unknown", { card }));
  }
  return info;
};

const HandSlot = ({ card, onRemove }: { card: Card; onRemove: () => void }) => {
  const t = useT();
  const info = infoFor(card);
  return (
    <button
      type="button"
      className="relative inline-flex h-[56px] w-[44px] max-w-full items-center justify-center rounded-lg p-0 hover:ring-2 hover:ring-ink-red max-md:h-12 max-md:w-9"
      title={t("debugger.hand.removeTitle")}
      aria-label={t("debugger.hand.removeAria", {
        color: t(info.colorKey),
        item: t(info.itemKey),
        value: info.value,
      })}
      onClick={onRemove}
    >
      <CardFace card={card} />
      <SlotX />
    </button>
  );
};

export const HandSlots = ({ hand, onRemove }: { hand: Card[]; onRemove: (index: number) => void }) => (
  <div className="mx-auto mt-1 mb-3 grid grid-cols-[repeat(6,44px)] justify-center gap-1.5 max-md:mt-0 max-md:mb-1 max-md:grid-cols-[repeat(6,36px)] max-md:gap-1">
    {Array.from({ length: 6 }, (_, index) => {
      const card = hand[index];
      if (card === undefined) {
        return (
          <span
            key={index}
            className="inline-flex h-[56px] w-[44px] max-w-full items-center justify-center rounded-lg border border-dashed border-line bg-raised p-0 max-md:h-12 max-md:w-9"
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
