import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { CardFace } from "../components/cards.tsx";

interface HandCardProps {
  card: number;
  selected: boolean;
  badge: number | undefined;
  disabled: boolean;
  onToggle: () => void;
}

const HandCard = ({ card, selected, badge, disabled, onToggle }: HandCardProps) => {
  const t = useT();
  return (
    <button
      type="button"
      className={cn(
        "relative rounded-lg p-0 transition-colors disabled:cursor-default",
        selected && "outline outline-[3px] outline-offset-2 outline-primary"
      )}
      disabled={disabled}
      aria-pressed={selected}
      aria-label={t("play.action.pickCard")}
      onClick={onToggle}
    >
      <CardFace card={card} size="hand" />
      {badge === undefined ? null : (
        <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-primary font-mono text-[11px] leading-none font-bold text-primary-foreground">
          {badge}
        </span>
      )}
    </button>
  );
};

interface PlayHandProps {
  hand: number[];
  selected: number[];
  competition: boolean;
  disabled: boolean;
  onToggle: (index: number) => void;
}

export const PlayHand = ({ hand, selected, competition, disabled, onToggle }: PlayHandProps) => (
  <div className="flex flex-nowrap items-end justify-center gap-2 max-md:gap-0.5">
    {hand.map((card, index) => {
      const order = selected.indexOf(index);
      const badge = competition && order !== -1 ? Math.floor(order / 2) + 1 : undefined;
      return (
        <HandCard
          key={`${index}-${card}`}
          card={card}
          selected={order !== -1}
          badge={badge}
          disabled={disabled}
          onToggle={() => {
            onToggle(index);
          }}
        />
      );
    })}
  </div>
);
