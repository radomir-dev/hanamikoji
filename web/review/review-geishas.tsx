import { cn } from "@/lib/utils";

import { CardFace, cardName } from "../components/cards.tsx";
import type { CardInfo } from "../components/cards.tsx";
import { GeishaCard } from "../components/geisha-card.tsx";
import type { Favor } from "../components/geisha-card.tsx";
import { EMPTY, MUTED, PILE_COUNT, PILE_LABEL, PILE_VALUE, UNKNOWN_PILL } from "./classes.ts";
import type { Projection, ReviewData } from "./types.ts";

const CARD_GAP: Record<number, string> = {
  1: "",
  2: "ml-[3px]",
  3: "ml-[min(3px,calc((100cqw_-_100px)/2))]",
  4: "ml-[min(3px,calc((100cqw_-_126px)/3))]",
  5: "ml-[min(3px,calc((100cqw_-_152px)/4))]",
};

const SIDE_PILE =
  "flex flex-col items-center gap-1 rounded-[10px] border border-line bg-surface px-1 py-2 text-[10px] max-[620px]:flex-1";

const PublicStack = ({ count, card, cards }: { count: number; card: number; cards: readonly CardInfo[] }) => {
  if (!count) {
    return <span className={EMPTY}>—</span>;
  }
  const gap = CARD_GAP[count] ?? "";
  return (
    <span className="inline-flex min-w-0 flex-nowrap items-center justify-center">
      {Array.from({ length: count }, (_, index) => (
        <CardFace key={index} card={card} cards={cards} size="sm" className={index > 0 ? gap : undefined} />
      ))}
      <span className={cn("ml-[3px] flex-none", PILE_COUNT)}>{count}</span>
    </span>
  );
};

const SidePiles = ({ projected, data }: { projected: Projection; data: ReviewData }) => (
  <div className="flex flex-[0_0_68px] flex-col gap-[7px] max-[620px]:flex-row">
    <aside className={SIDE_PILE}>
      <span className={PILE_LABEL}>Talia</span>
      <span className={PILE_VALUE}>{projected.deckRemaining}</span>
      <span className={MUTED}>kart</span>
    </aside>
    <aside className={SIDE_PILE}>
      <span className={PILE_LABEL}>Pudełko</span>
      {projected.truth ? (
        <CardFace card={projected.removed} cards={data.cards} size="sm" />
      ) : (
        <span className={UNKNOWN_PILL}>?</span>
      )}
    </aside>
  </div>
);

interface BoardContext {
  projected: Projection;
  data: ReviewData;
  heroSeat: number;
  opponentSeat: number;
  heroName: string | undefined;
  oppName: string | undefined;
  names: Record<string, string>;
}

const playerName = (data: ReviewData, names: Record<string, string>, seat: number): string | undefined => {
  const player = data.players[seat];
  return player ? names[player.id] : undefined;
};

const favorFor = (owner: number | undefined, heroSeat: number, opponentSeat: number): Favor => {
  if (owner === heroSeat) {
    return "me";
  }
  if (owner === opponentSeat) {
    return "opp";
  }
  return "none";
};

const GeishaSlot = ({ g, board }: { g: number; board: BoardContext }) => {
  const { projected, data, heroSeat, opponentSeat, heroName, oppName, names } = board;
  const owner = projected.marks[g];
  const ownerName = owner === 0 || owner === 1 ? playerName(data, names, owner) : "wolna gejsza";
  const favorLabel = `Żeton przychylności: ${ownerName}`;
  return (
    <article className="@container flex min-w-0 flex-col items-center gap-[5px]">
      <div className="flex min-h-[42px] items-center justify-center" title={`Karty gracza ${oppName}`}>
        <PublicStack count={projected.public[opponentSeat]?.[g] ?? 0} card={g} cards={data.cards} />
      </div>
      <GeishaCard
        card={g}
        cards={data.cards}
        favor={favorFor(owner, heroSeat, opponentSeat)}
        label={`${cardName(g, data.cards)}, ${ownerName}`}
        favorLabel={favorLabel}
      />
      <div className="flex min-h-[42px] items-center justify-center" title={`Karty gracza ${heroName}`}>
        <PublicStack count={projected.public[heroSeat]?.[g] ?? 0} card={g} cards={data.cards} />
      </div>
    </article>
  );
};

export const Board = ({
  projected,
  data,
  heroSeat,
  opponentSeat,
  names,
}: {
  projected: Projection;
  data: ReviewData;
  heroSeat: number;
  opponentSeat: number;
  names: Record<string, string>;
}) => {
  const heroName = playerName(data, names, heroSeat);
  const oppName = playerName(data, names, opponentSeat);
  const board = { projected, data, heroSeat, opponentSeat, heroName, oppName, names };
  return (
    <div className="flex items-stretch gap-2.5 max-[620px]:flex-col">
      <div className="grid min-w-0 flex-1 grid-cols-7 gap-[7px] max-[1000px]:grid-cols-[repeat(7,minmax(94px,1fr))] max-[1000px]:overflow-x-auto max-[1000px]:pb-[3px]">
        {data.cards.map((_, g) => (
          <GeishaSlot key={g} g={g} board={board} />
        ))}
      </div>
      <SidePiles projected={projected} data={data} />
    </div>
  );
};
