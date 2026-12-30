import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { cardName } from "../components/cards.tsx";
import type { CardPiece } from "./play-cards-model.ts";
import { HAND_SLOT, SlotBox, SlotButton } from "./play-slot-primitives.tsx";

const ROW_SLOTS = 8;
const LOGICAL_SLOT = cn(HAND_SLOT, "border-transparent bg-transparent");

const handSlots = (hand: CardPiece[]): (CardPiece | null)[] => {
  const slots: (CardPiece | null)[] = Array.from({ length: ROW_SLOTS }, () => null);
  for (const [index, card] of hand.entries()) {
    slots[ROW_SLOTS - hand.length + index] = card;
  }
  return slots;
};

const handLabel = (t: ReturnType<typeof useT>, value: number | null | undefined): string => {
  if (value === null || value === undefined) {
    return t("game.table.hand");
  }
  return cardName(t, value);
};

const canPickHand = (active: boolean, card: CardPiece | null, onToggle: ((id: string) => void) | undefined): boolean =>
  active && card !== null && onToggle !== undefined;

interface HandSlotItemProps {
  owner: "human" | "bot";
  slot: number;
  card: CardPiece | null;
  active: boolean;
  selectedIds: string[];
  onToggle?: (id: string) => void;
}

const HandSlotItem = ({ owner, slot, card, active, selectedIds, onToggle }: HandSlotItemProps) => {
  const t = useT();
  if (owner === "bot") {
    return <SlotBox id={`bot-slot-${slot}`} className={LOGICAL_SLOT} />;
  }
  const enabled = canPickHand(active, card, onToggle);
  return (
    <SlotButton
      id={`human-slot-${slot}`}
      className={LOGICAL_SLOT}
      label={handLabel(t, card?.value)}
      disabled={!enabled}
      pressed={card !== null && selectedIds.includes(card.id)}
      onClick={enabled && card !== null ? () => onToggle?.(card.id) : undefined}
    />
  );
};

export const HandSlots = (props: {
  owner: "human" | "bot";
  hand: CardPiece[];
  active: boolean;
  selectedIds: string[];
  onToggle?: (id: string) => void;
}) => (
  <div className="flex w-full items-end justify-center gap-[clamp(2px,0.7vw,4px)]">
    {handSlots(props.hand).map((card, slot) => (
      <HandSlotItem
        key={slot}
        owner={props.owner}
        slot={slot}
        card={card}
        active={props.active}
        selectedIds={props.selectedIds}
        onToggle={props.onToggle}
      />
    ))}
  </div>
);
