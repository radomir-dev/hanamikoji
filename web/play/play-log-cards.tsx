import { CardFace } from "../components/cards.tsx";
import type { PlayHistoryEntry } from "./types.ts";

export const KnownCards = ({ cards }: { cards: readonly (number | null)[] }) => (
  <span className="inline-flex shrink-0 gap-1">
    {cards.map((card, index) =>
      card === null ? (
        <span
          key={index}
          className="grid h-[27px] w-[18px] place-items-center rounded-[3px] border border-dashed border-line text-[10px] text-text-2"
        >
          ?
        </span>
      ) : (
        <CardFace key={index} card={card} size="sm" className="w-[18px] rounded-[3px]" />
      )
    )}
  </span>
);

export const EntryCards = ({ entry }: { entry: PlayHistoryEntry }) => {
  if (entry.groups !== undefined) {
    return (
      <span className="inline-flex shrink-0 flex-nowrap gap-2">
        {entry.groups.map((group, index) => (
          <KnownCards key={index} cards={group} />
        ))}
      </span>
    );
  }
  return entry.cards === undefined ? null : <KnownCards cards={entry.cards} />;
};
