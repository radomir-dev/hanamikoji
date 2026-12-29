import { useT } from "@/lib/i18n/use-t.ts";

import { cardName } from "../components/cards.tsx";
import { countCards } from "./card-counts.ts";
import { PoolCard, RemoveSlots } from "./prompt-shared.tsx";
import type { ActionName, Card } from "./types.ts";

const GroupBox = ({
  title,
  cards,
  offset,
  onRemove,
}: {
  title: string;
  cards: Card[];
  offset: number;
  onRemove: (index: number) => void;
}) => (
  <div className="rounded-xl border border-dashed border-line bg-raised px-1.5 pt-1.5 pb-2">
    <span className="mb-1 block text-center text-[9px] font-bold tracking-[0.08em] text-text-2 uppercase">{title}</span>
    <div className="grid grid-cols-[repeat(2,44px)] gap-1.5">
      <RemoveSlots cards={cards} slots={2} offset={offset} onRemove={onRemove} />
    </div>
  </div>
);

export const SelectionBox = ({
  action,
  selected,
  needs,
  onRemove,
}: {
  action: ActionName;
  selected: Card[];
  needs: number;
  onRemove: (index: number) => void;
}) => {
  const t = useT();
  if (action === "competition") {
    return (
      <div className="grid grid-cols-[repeat(2,auto)] items-start gap-2">
        <GroupBox title={t("game.group.a")} cards={selected.slice(0, 2)} offset={0} onRemove={onRemove} />
        <GroupBox title={t("game.group.b")} cards={selected.slice(2, 4)} offset={2} onRemove={onRemove} />
      </div>
    );
  }
  return (
    <div className="flex min-h-[54px] items-center gap-2">
      <RemoveSlots cards={selected} slots={needs} offset={0} onRemove={onRemove} />
    </div>
  );
};

interface ActionPoolProps {
  counts: number[];
  selected: Card[];
  needs: number;
  onAddCard: (card: Card) => void;
}

export const ActionPool = ({ counts, selected, needs, onAddCard }: ActionPoolProps) => {
  const t = useT();
  const picked = countCards(selected);
  return (
    <div className="flex flex-nowrap items-stretch gap-2 overflow-x-auto p-0.5">
      {counts.map((count, card) => {
        if (count === 0) {
          return null;
        }
        const left = count - (picked[card] ?? 0);
        return (
          <PoolCard
            key={card}
            card={card}
            badge={t("debugger.prompt.remaining", { count: left })}
            disabled={left <= 0 || (selected.length >= needs && needs > 1)}
            title={t("debugger.prompt.poolAdd", { card: cardName(t, card) })}
            onClick={() => {
              onAddCard(card);
            }}
          />
        );
      })}
    </div>
  );
};
