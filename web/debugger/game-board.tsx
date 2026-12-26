import { cn } from "@/lib/utils";

import { CARD_INFO, CardFace, cardName } from "../components/cards.tsx";
import { GeishaCard } from "../components/geisha-card.tsx";
import type { Favor } from "../components/geisha-card.tsx";
import type { Card, PlayerSide, SessionSnapshot } from "./types.ts";
import { EmptyDash } from "./ui.tsx";

const OWNER_LABEL: Record<string, string> = { none: "Wolna gejsza", human: "Przeciwnik", bot: "Bot" };
const OWNER_KEYS: PlayerSide[] = ["human", "bot"];
const FAVOR_TOKENS: Favor[] = ["opp", "me"];
const STACK_SPACING: Record<number, string> = {
  3: "ml-[min(3px,calc((100cqw_-_100px)/2))]",
  4: "ml-[min(3px,calc((100cqw_-_126px)/3))]",
  5: "ml-[min(3px,calc((100cqw_-_152px)/4))]",
};

const Stack = ({ card, count }: { card: Card; count: number }) => {
  if (count === 0) {
    return <EmptyDash />;
  }
  const spacing = STACK_SPACING[count] ?? "ml-[3px]";
  return (
    <span className="flex min-w-0 items-center justify-center" data-count={count}>
      {Array.from({ length: count }, (_, index) => (
        <CardFace
          key={index}
          card={card}
          size="sm"
          className={cn("shadow-[0_-1px_0_#ffffff4d,0_1px_2px_#0000004d]", index > 0 && spacing)}
        />
      ))}
    </span>
  );
};

export const Board = ({ session }: { session: SessionSnapshot }) => (
  <div className="grid min-w-[720px] grid-cols-[repeat(7,minmax(96px,1fr))] gap-2">
    {CARD_INFO.map((_, g) => {
      const owner = session.marks[g] ?? -1;
      const ownerKey = OWNER_KEYS[owner] ?? "none";
      const favor: Favor = FAVOR_TOKENS[owner] ?? "none";
      const ownerLabel = OWNER_LABEL[ownerKey] ?? "Wolna gejsza";
      return (
        <article key={g} className="[container-type:inline-size] flex min-w-0 flex-col gap-1.5">
          <div className="flex h-[66px] w-full items-end justify-center gap-[3px] py-0.5">
            <Stack card={g} count={session.public.human[g] ?? 0} />
          </div>
          <GeishaCard
            card={g}
            favor={favor}
            label={`${cardName(g)}, ${ownerLabel}`}
            favorLabel={`Żeton przychylności: ${ownerLabel}`}
          />
          <div className="flex h-[66px] w-full items-start justify-center gap-[3px] py-0.5">
            <Stack card={g} count={session.public.bot[g] ?? 0} />
          </div>
        </article>
      );
    })}
  </div>
);
