import { translateCurrent, useT } from "@/lib/i18n/use-t.ts";

import { CARD_COUNTS, CARD_INFO } from "../components/cards.tsx";
import type { CardInfo } from "../components/cards.tsx";
import { countCards } from "./card-counts.ts";
import { CardStack } from "./card-stack.tsx";
import type { Card } from "./types.ts";

const infoFor = (card: Card): CardInfo => {
  const info = CARD_INFO[card];
  if (!info) {
    throw new Error(translateCurrent("debugger.card.unknown", { card }));
  }
  return info;
};

export const HandPicker = ({ hand, onAdd }: { hand: Card[]; onAdd: (card: Card) => void }) => {
  const t = useT();
  const counts = countCards(hand);
  return (
    <div className="card-picker grid grid-cols-7 gap-2 max-md:gap-1">
      {CARD_COUNTS.map((total, card) => {
        const left = total - (counts[card] ?? 0);
        const disabled = left <= 0 || hand.length >= 6;
        const info = infoFor(card);
        const color = t(info.colorKey);
        const item = t(info.itemKey);
        return (
          <button
            key={card}
            type="button"
            className="card-choice relative flex flex-col items-center rounded-[11px] px-2 py-2.5 disabled:opacity-[0.38] max-md:px-0.5 max-md:py-1"
            disabled={disabled}
            aria-label={t("game.card.ariaCopies", { color, item, count: left })}
            title={left > 0 ? t("game.card.add", { color, item }) : t("debugger.setup.noCopies")}
            onClick={() => {
              onAdd(card);
            }}
          >
            <CardStack card={card} total={total} left={left} />
          </button>
        );
      })}
    </div>
  );
};
