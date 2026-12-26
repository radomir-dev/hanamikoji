import { cn } from "@/lib/utils";

import { CardFace } from "./cards.tsx";
import type { CardInfo } from "./cards.tsx";

export type Favor = "me" | "opp" | "none";

export const GeishaCard = ({
  card,
  cards,
  favor,
  label,
  favorLabel,
}: {
  card: number;
  cards?: readonly CardInfo[];
  favor: Favor;
  label: string;
  favorLabel: string;
}) => (
  <div className="relative w-full" aria-label={label}>
    <CardFace card={card} cards={cards} size="fill" className="shadow-card" />
    <span
      className={cn(
        "absolute top-1/2 left-1/2 size-[26%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F4F0F6] shadow-[0_1px_0_#B9AD9C,0_2px_5px_#0008] transition-transform",
        favor === "me" && "translate-y-[calc(-50%+112%)]",
        favor === "opp" && "translate-y-[calc(-50%-112%)]"
      )}
      aria-label={favorLabel}
      title={favorLabel}
    />
  </div>
);
