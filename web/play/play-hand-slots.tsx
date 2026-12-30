import { useT } from "@/lib/i18n/use-t.ts";

import { cardName } from "../components/cards.tsx";
import type { CardPiece } from "./play-cards-model.ts";
import { HAND_SLOT, SlotBox, SlotButton } from "./play-slot-primitives.tsx";

const ROW_SLOTS = 7;
const LOGICAL_SLOT = `${HAND_SLOT} border-transparent bg-transparent`;
const ROW_GAP = "gap-[clamp(2px,0.7vw,4px)]";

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
  slot: number;
  card: CardPiece | null;
  active: boolean;
  selectedIds: string[];
  onToggle?: (id: string) => void;
}

const HumanHandSlot = ({ slot, card, active, selectedIds, onToggle }: HandSlotItemProps) => {
  const t = useT();
  const enabled = canPickHand(active, card, onToggle);
  return (
    <SlotButton
      id={`human-hand-${slot}`}
      className={LOGICAL_SLOT}
      label={handLabel(t, card?.value)}
      disabled={!enabled}
      pressed={card !== null && selectedIds.includes(card.id)}
      onClick={enabled && card !== null ? () => onToggle?.(card.id) : undefined}
    />
  );
};

const ReservedSlots = ({ owner }: { owner: "human" | "bot" }) => (
  <>
    <SlotBox id={`${owner}-secret`} className={LOGICAL_SLOT} />
    <SlotBox id={`${owner}-discard`} className={LOGICAL_SLOT} />
  </>
);

export const HandSlots = (props: {
  owner: "human" | "bot";
  hand: CardPiece[];
  active: boolean;
  selectedIds: string[];
  onToggle?: (id: string) => void;
}) => (
  <div className={`flex w-full items-end justify-center ${ROW_GAP}`}>
    <ReservedSlots owner={props.owner} />
    {handSlots(props.hand).map((card, slot) =>
      props.owner === "bot" ? (
        <SlotBox key={slot} id={`bot-hand-${slot}`} className={LOGICAL_SLOT} />
      ) : (
        <HumanHandSlot
          key={slot}
          slot={slot}
          card={card}
          active={props.active}
          selectedIds={props.selectedIds}
          onToggle={props.onToggle}
        />
      )
    )}
  </div>
);
