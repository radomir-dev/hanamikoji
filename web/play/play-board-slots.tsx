import { useT } from "@/lib/i18n/use-t.ts";
import type { Translate } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { CARD_INFO, cardName } from "../components/cards.tsx";
import { GeishaCard } from "../components/geisha-card.tsx";
import type { Favor } from "../components/geisha-card.tsx";
import type { CardPiece } from "./play-cards-model.ts";
import { useSlotRef } from "./play-slot-context.ts";
import type { PlaySnapshot } from "./types.ts";

const PublicAnchor = ({ id, count }: { id: string; count: number }) => {
  const ref = useSlotRef(id);
  if (count === 0) {
    return <span className="text-[10px] text-text-2 opacity-[0.65] md:text-sm">—</span>;
  }
  return <div ref={ref} className="h-[24px] w-full md:h-[48px] short:h-[18px]" />;
};

const ownerInfo = (
  owner: number,
  topName: string,
  bottomName: string,
  t: Translate
): { favor: Favor; label: string } => {
  if (owner === 0) {
    return { favor: "opp", label: topName };
  }
  if (owner === 1) {
    return { favor: "me", label: bottomName };
  }
  return { favor: "none", label: t("game.table.freeGeisha") };
};

const PublicRow = ({ id, count, align }: { id: string; count: number; align: "items-end" | "items-start" }) => (
  <div className={cn("flex h-[24px] w-full justify-center md:h-[48px] short:h-[18px]", align)}>
    <PublicAnchor id={id} count={count} />
  </div>
);

interface BoardColumnProps {
  g: number;
  snapshot: PlaySnapshot;
  topName: string;
  bottomName: string;
  pieces: CardPiece[];
}

const BoardColumn = ({ g, snapshot, topName, bottomName, pieces }: BoardColumnProps) => {
  const t = useT();
  const { favor, label } = ownerInfo(snapshot.marks[g] ?? -1, topName, bottomName, t);
  const topCount = pieces.filter((card) => card.zone === "public-top" && card.geisha === g).length;
  const bottomCount = pieces.filter((card) => card.zone === "public-bottom" && card.geisha === g).length;
  return (
    <article className="[container-type:inline-size] flex min-w-0 flex-col gap-0.5 md:gap-1.5">
      <PublicRow id={`public-top-${g}`} count={topCount} align="items-end" />
      <GeishaCard
        card={g}
        favor={favor}
        label={t("game.table.cardLabel", { card: cardName(t, g), owner: label })}
        favorLabel={t("game.table.favorLabel", { name: label })}
        highlighted={snapshot.highlighted_geisha === g}
      />
      <PublicRow id={`public-bottom-${g}`} count={bottomCount} align="items-start" />
    </article>
  );
};

export const PlayBoardSlots = ({
  snapshot,
  pieces,
  topName,
  bottomName,
}: {
  snapshot: PlaySnapshot;
  pieces: CardPiece[];
  topName: string;
  bottomName: string;
}) => (
  <div className="grid min-w-0 grid-cols-7 gap-0.5 md:min-w-[720px] md:grid-cols-[repeat(7,minmax(96px,1fr))] md:gap-2 short:mx-auto short:w-full short:max-w-[calc((100dvh_-_306px)*4.67_+_12px)] short:min-w-0 short:grid-cols-7 short:gap-0.5 short:[grid-area:board]">
    {CARD_INFO.map((_, g) => (
      <BoardColumn key={g} g={g} snapshot={snapshot} topName={topName} bottomName={bottomName} pieces={pieces} />
    ))}
  </div>
);
