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
    return <span className="text-text-2 opacity-[0.65]">—</span>;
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

interface BoardProps {
  marks: readonly number[];
  publicTop: readonly number[];
  publicBottom: readonly number[];
  topSeat: number;
  bottomSeat: number;
  topName: string;
  bottomName: string;
}

interface OwnerInfo {
  favor: Favor;
  label: string;
}

const ownerInfo = (
  owner: number,
  board: Pick<BoardProps, "topSeat" | "bottomSeat" | "topName" | "bottomName">
): OwnerInfo => {
  if (owner === board.topSeat) {
    return { favor: "opp", label: board.topName };
  }
  if (owner === board.bottomSeat) {
    return { favor: "me", label: board.bottomName };
  }
  return { favor: "none", label: "wolna gejsza" };
};

const GeishaColumn = ({ g, board }: { g: number; board: BoardProps }) => {
  const { favor, label } = ownerInfo(board.marks[g] ?? -1, board);
  const favorLabel = `Żeton przychylności: ${label}`;
  return (
    <article className="[container-type:inline-size] flex min-w-0 flex-col gap-1.5">
      <div className="flex h-[66px] w-full items-end justify-center gap-[3px] py-0.5">
        <Stack card={g} count={board.publicTop[g] ?? 0} />
      </div>
      <GeishaCard card={g} favor={favor} label={`${cardName(g)}, ${label}`} favorLabel={favorLabel} />
      <div className="flex h-[66px] w-full items-start justify-center gap-[3px] py-0.5">
        <Stack card={g} count={board.publicBottom[g] ?? 0} />
      </div>
    </article>
  );
};

export const Board = (props: BoardProps) => (
  <div className="grid min-w-[720px] grid-cols-[repeat(7,minmax(96px,1fr))] gap-2">
    {CARD_INFO.map((_, g) => (
      <GeishaColumn key={g} g={g} board={props} />
    ))}
  </div>
);
