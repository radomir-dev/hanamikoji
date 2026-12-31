import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { OFFER_SLOT, SlotBox } from "./play-slot-primitives.tsx";
import type { PlaySnapshot } from "./types.ts";

interface OfferChoiceProps {
  ids: string[];
  label: string;
  disabled: boolean;
  selected: boolean;
  className?: string;
  onPick: () => void;
}

const OfferChoiceButton = ({ ids, label, disabled, selected, className, onPick }: OfferChoiceProps) => (
  <button
    type="button"
    className={cn(
      "flex shrink-0 cursor-pointer items-center gap-1 rounded-md transition-shadow duration-200 disabled:cursor-default",
      selected && "ring-2 ring-primary ring-offset-2 ring-offset-surface",
      className
    )}
    aria-label={label}
    aria-pressed={selected}
    disabled={disabled}
    onClick={onPick}
  >
    {ids.map((id) => (
      <SlotBox key={id} id={id} className={OFFER_SLOT} />
    ))}
  </button>
);

const GiftSlots = ({
  cards,
  pickable,
  selected,
  onSelect,
}: {
  cards: number[];
  pickable: boolean;
  selected: number | null;
  onSelect: (index: number) => void;
}) => {
  const t = useT();
  const label = pickable ? t("play.offer.pickCard") : t("game.table.hand");
  return (
    <div className="flex items-center justify-center gap-3 md:gap-5 short:gap-2">
      {cards.map((_, index) => (
        <OfferChoiceButton
          key={index}
          ids={[`offer-${index}`]}
          label={label}
          disabled={!pickable}
          selected={selected === index}
          onPick={() => {
            onSelect(index);
          }}
        />
      ))}
    </div>
  );
};

const GroupSlots = ({
  pickable,
  selected,
  onSelect,
}: {
  pickable: boolean;
  selected: number | null;
  onSelect: (index: number) => void;
}) => {
  const t = useT();
  return (
    <div className="flex items-center justify-center gap-3 md:gap-5 short:gap-2">
      {[0, 1].map((group) => (
        <OfferChoiceButton
          key={group}
          ids={[`offer-${group * 2}`, `offer-${group * 2 + 1}`]}
          label={pickable ? t("play.offer.pickGroupLabel", { n: group + 1 }) : t("game.table.hand")}
          disabled={!pickable}
          selected={selected === group}
          className={group === 1 ? "ml-2 md:ml-4" : undefined}
          onPick={() => {
            onSelect(group);
          }}
        />
      ))}
    </div>
  );
};

export const OfferSlots = ({ snapshot, onChoice }: { snapshot: PlaySnapshot; onChoice: (index: number) => void }) => {
  const t = useT();
  const [selected, setSelected] = useState<number | null>(null);
  const offer = snapshot.pending;
  if (offer === null) {
    return null;
  }
  const pickable = snapshot.phase === "human_choice";
  return (
    <div className="flex items-center justify-center gap-2 md:gap-3 short:gap-1.5">
      {offer.kind === "gift" ? (
        <GiftSlots cards={offer.cards} pickable={pickable} selected={selected} onSelect={setSelected} />
      ) : (
        <GroupSlots pickable={pickable} selected={selected} onSelect={setSelected} />
      )}
      <Button
        size="sm"
        className="h-9 min-w-12 px-3 text-xs short:h-7 short:min-w-9 short:px-2 short:text-[11px]"
        disabled={!pickable || selected === null}
        onClick={() => {
          if (selected !== null) {
            onChoice(selected);
          }
        }}
      >
        {t("play.offer.confirm")}
      </Button>
    </div>
  );
};
