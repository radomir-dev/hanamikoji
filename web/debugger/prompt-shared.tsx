import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { CardFace } from "../components/cards.tsx";
import type { Card } from "./types.ts";
import { SlotX } from "./ui.tsx";

const SLOT_CLASS =
  "relative inline-flex h-[54px] w-11 items-center justify-center rounded-lg border border-line bg-surface p-0 max-md:h-[38px] max-md:w-7 max-md:rounded-md";

const FilledSlot = ({ card, index, onRemove }: { card: Card; index: number; onRemove: (index: number) => void }) => {
  const t = useT();
  return (
    <button
      type="button"
      className={cn(SLOT_CLASS, "hover:border-ink-red")}
      title={t("play.action.removeCard")}
      onClick={() => {
        onRemove(index);
      }}
    >
      <CardFace card={card} size="sm" />
      <SlotX />
    </button>
  );
};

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
      return <span key={index} className={cn(SLOT_CLASS, "border-dashed bg-raised")} aria-hidden="true" />;
    }
    return <FilledSlot key={index} card={card} index={index + offset} onRemove={onRemove} />;
  });
