import { useT } from "@/lib/i18n/use-t.ts";
import type { Translate } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { CARD_INFO, CardFace, cardName } from "../cards.tsx";
import { GeishaCard } from "../geisha-card.tsx";
import type { Favor } from "../geisha-card.tsx";

const STACK_SPACING: Record<number, string> = {
  3: "ml-[min(3px,calc((100cqw_-_100px)/2))]",
  4: "ml-[min(3px,calc((100cqw_-_126px)/3))]",
  5: "ml-[min(3px,calc((100cqw_-_152px)/4))]",
};

const Stack = ({ card, count }: { card: number; count: number }) => {
  if (count === 0) {
    return <span className="text-[10px] text-text-2 opacity-[0.65] md:text-sm">—</span>;
  }
  const spacing = STACK_SPACING[count] ?? "ml-[3px]";
  return (
    <>
      <span className="hidden min-w-0 items-center justify-center md:flex" data-count={count}>
        {Array.from({ length: count }, (_, index) => (
          <CardFace
            key={index}
            card={card}
            size="sm"
            className={cn("shadow-[0_-1px_0_#ffffff4d,0_1px_2px_#0000004d]", index > 0 && spacing)}
          />
        ))}
      </span>
      <span className="flex min-w-0 items-center justify-center md:hidden" data-count={count}>
        {Array.from({ length: count }, (_, index) => (
          <CardFace key={index} card={card} size="xs" className={cn(index > 0 && "-ml-[13px]")} />
        ))}
      </span>
    </>
  );
};

interface BoardProps {
  marks: readonly number[];
  publicTop: readonly number[];
  publicBottom: readonly number[];
  topSeat: number;
  bottomSeat: number;
  topName: string;
  bottomName: string;
  highlighted?: number | null;
}

interface OwnerInfo {
  favor: Favor;
  label: string;
}

const ownerInfo = (
  owner: number,
  board: Pick<BoardProps, "topSeat" | "bottomSeat" | "topName" | "bottomName">,
  t: Translate
): OwnerInfo => {
  if (owner === board.topSeat) {
    return { favor: "opp", label: board.topName };
  }
  if (owner === board.bottomSeat) {
    return { favor: "me", label: board.bottomName };
  }
  return { favor: "none", label: t("game.table.freeGeisha") };
};

const GeishaColumn = ({ g, board }: { g: number; board: BoardProps }) => {
  const t = useT();
  const { favor, label } = ownerInfo(board.marks[g] ?? -1, board, t);
  const favorLabel = t("game.table.favorLabel", { name: label });
  return (
    <article className="[container-type:inline-size] flex min-w-0 flex-col gap-0.5 md:gap-1.5">
      <div className="flex h-[21px] w-full items-end justify-center gap-[1px] py-0 md:h-[66px] md:gap-[3px] md:py-0.5">
        <Stack card={g} count={board.publicTop[g] ?? 0} />
      </div>
      <GeishaCard
        card={g}
        favor={favor}
        label={t("game.table.cardLabel", { card: cardName(t, g), owner: label })}
        favorLabel={favorLabel}
        highlighted={board.highlighted === g}
      />
      <div className="flex h-[21px] w-full items-start justify-center gap-[1px] py-0 md:h-[66px] md:gap-[3px] md:py-0.5">
        <Stack card={g} count={board.publicBottom[g] ?? 0} />
      </div>
    </article>
  );
};

export const Board = (props: BoardProps) => (
  <div className="grid min-w-0 grid-cols-7 gap-1 md:min-w-[720px] md:grid-cols-[repeat(7,minmax(96px,1fr))] md:gap-2">
    {CARD_INFO.map((_, g) => (
      <GeishaColumn key={g} g={g} board={props} />
    ))}
  </div>
);
