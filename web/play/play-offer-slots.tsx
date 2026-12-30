import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { OFFER_SLOT, SlotBox } from "./play-slot-primitives.tsx";
import type { PlaySnapshot } from "./types.ts";

const OfferChoiceButton = ({
  ids,
  label,
  disabled,
  className,
  onPick,
}: {
  ids: string[];
  label: string;
  disabled: boolean;
  className?: string;
  onPick: () => void;
}) => (
  <button
    type="button"
    className={cn("flex cursor-pointer items-center gap-1 rounded-md disabled:cursor-default", className)}
    aria-label={label}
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
  onChoice,
}: {
  cards: number[];
  pickable: boolean;
  onChoice: (index: number) => void;
}) => {
  const t = useT();
  const label = pickable ? t("play.offer.pickCard") : t("game.table.hand");
  return (
    <div className="flex items-center justify-center gap-3 md:gap-5">
      {cards.map((_, index) => (
        <OfferChoiceButton
          key={index}
          ids={[`offer-${index}`]}
          label={label}
          disabled={!pickable}
          onPick={() => {
            onChoice(index);
          }}
        />
      ))}
    </div>
  );
};

const GroupSlots = ({ pickable, onChoice }: { pickable: boolean; onChoice: (index: number) => void }) => {
  const t = useT();
  return (
    <div className="flex items-center justify-center gap-3 md:gap-5">
      {[0, 1].map((group) => (
        <OfferChoiceButton
          key={group}
          ids={[`offer-${group * 2}`, `offer-${group * 2 + 1}`]}
          label={pickable ? t("play.offer.pickGroupLabel", { n: group + 1 }) : t("game.table.hand")}
          disabled={!pickable}
          className={group === 1 ? "ml-2 md:ml-4" : undefined}
          onPick={() => {
            onChoice(group);
          }}
        />
      ))}
    </div>
  );
};

export const OfferSlots = ({ snapshot, onChoice }: { snapshot: PlaySnapshot; onChoice: (index: number) => void }) => {
  const offer = snapshot.pending;
  if (offer === null) {
    return null;
  }
  const pickable = snapshot.phase === "human_choice";
  if (offer.kind === "gift") {
    return <GiftSlots cards={offer.cards} pickable={pickable} onChoice={onChoice} />;
  }
  return <GroupSlots pickable={pickable} onChoice={onChoice} />;
};
