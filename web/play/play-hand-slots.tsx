import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { cardName } from "../components/cards.tsx";
import type { CardPiece } from "./play-cards-model.ts";
import { ACTION_SLOT, HAND_SLOT, SlotBox, SlotButton } from "./play-slot-primitives.tsx";
import type { PlaySnapshot } from "./types.ts";

export const PlayedSlots = ({ owner, snapshot }: { owner: "human" | "bot"; snapshot: PlaySnapshot }) => {
  const used = owner === "human" ? snapshot.used.human : snapshot.used.bot;
  const secretUsed = used.includes("secret");
  const tradeUsed = used.includes("trade_off");
  if (!secretUsed && !tradeUsed) {
    return null;
  }
  const slots = secretUsed ? [0] : [];
  if (tradeUsed) {
    slots.push(secretUsed ? 1 : 0);
  }
  return (
    <div className="flex shrink-0 items-center gap-1">
      {slots.map((slot) => (
        <SlotBox
          key={slot}
          id={`${owner}-action-${slot}`}
          className={cn(ACTION_SLOT, "border-transparent bg-transparent")}
        />
      ))}
    </div>
  );
};

const handSlots = (hand: CardPiece[]): (CardPiece | null)[] => {
  const slots: (CardPiece | null)[] = Array.from({ length: 7 }, () => null);
  for (const [index, card] of hand.entries()) {
    slots[7 - hand.length + index] = card;
  }
  return slots;
};

interface HandSlotItemProps {
  owner: "human" | "bot";
  slot: number;
  card: CardPiece | null;
  active: boolean;
  selectedIds: string[];
  onToggle?: (id: string) => void;
}

const handLabel = (t: ReturnType<typeof useT>, value: number | null | undefined): string => {
  if (value === null || value === undefined) {
    return t("game.table.hand");
  }
  return cardName(t, value);
};

const canPickHand = (active: boolean, card: CardPiece | null, onToggle: ((id: string) => void) | undefined): boolean =>
  active && card !== null && onToggle !== undefined;

const HandSlotItem = (props: HandSlotItemProps) => {
  const { owner, slot, card, active, selectedIds, onToggle } = props;
  const t = useT();
  if (owner === "bot") {
    return <SlotBox id={`bot-hand-${slot}`} className={HAND_SLOT} />;
  }
  const enabled = canPickHand(active, card, onToggle);
  const pressed = card !== null && selectedIds.includes(card.id);
  return (
    <SlotButton
      id={`human-hand-${slot}`}
      className={cn(HAND_SLOT, enabled && "cursor-pointer")}
      label={handLabel(t, card?.value)}
      disabled={!enabled}
      pressed={pressed}
      onClick={enabled && card !== null ? () => onToggle?.(card.id) : undefined}
    />
  );
};

export const HandSlots = ({
  owner,
  hand,
  active,
  selectedIds,
  onToggle,
}: {
  owner: "human" | "bot";
  hand: CardPiece[];
  active: boolean;
  selectedIds: string[];
  onToggle?: (id: string) => void;
}) => (
  <div className="flex shrink-0 items-end gap-[clamp(2px,0.7vw,4px)]">
    {handSlots(hand).map((card, slot) => (
      <HandSlotItem
        key={slot}
        owner={owner}
        slot={slot}
        card={card}
        active={active}
        selectedIds={selectedIds}
        onToggle={onToggle}
      />
    ))}
  </div>
);
