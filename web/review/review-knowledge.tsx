import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { CardFace } from "../components/cards.tsx";
import { MUTED, PANEL } from "./classes.ts";
import type { Projection, ReviewData, ViewProjection } from "./types.ts";

const SUIT_INK = [
  "text-suit-ink-0",
  "text-suit-ink-1",
  "text-suit-ink-2",
  "text-suit-ink-3",
  "text-suit-ink-4",
  "text-suit-ink-5",
  "text-suit-ink-6",
];

const KNOWLEDGE = cn(PANEL, "px-4 py-[15px]");

const UnseenGrid = ({ data, unseen }: { data: ReviewData; unseen: number[] }) => {
  const t = useT();
  return (
    <div className="mt-3 flex flex-wrap gap-2.5" title={t("review.knowledge.unseenTitle")}>
      {data.cards.map((_, card) => (
        <span
          key={card}
          className="inline-flex flex-col items-center gap-[5px] rounded-[11px] border border-line bg-background px-[9px] py-2"
        >
          <CardFace card={card} />
          <span className={cn("font-mono text-xs font-bold", SUIT_INK[card] ?? "")}>×{unseen[card] ?? 0}</span>
        </span>
      ))}
    </div>
  );
};

const PlayerKnowledge = ({
  projected,
  selection,
  data,
  names,
}: {
  projected: ViewProjection;
  selection: string;
  data: ReviewData;
  names: Record<string, string>;
}) => {
  const t = useT();
  const unseen = projected.unseen ?? [];
  const hidden = projected.opponentHidden ?? { secret: false, discards: 0 };
  const summary = t("review.knowledge.summary", {
    total: unseen.reduce((sum, count) => sum + count, 0),
    hand: projected.handCounts[projected.otherSeat] ?? 0,
    secret: hidden.secret ? 1 : 0,
    discards: hidden.discards,
  });
  return (
    <section className={KNOWLEDGE}>
      <h2 className="mb-[5px] font-serif text-lg font-semibold">
        {t("review.knowledge.title", { name: names[selection] ?? selection })}
      </h2>
      <p className={cn(MUTED, "leading-normal")}>{summary}</p>
      <UnseenGrid data={data} unseen={unseen} />
    </section>
  );
};

export const Knowledge = ({
  projected,
  selection,
  data,
  names,
}: {
  projected: Projection;
  selection: string;
  data: ReviewData;
  names: Record<string, string>;
}) => <PlayerKnowledge projected={projected} selection={selection} data={data} names={names} />;
