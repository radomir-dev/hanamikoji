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

const KNOWLEDGE = cn(PANEL, "px-[18px] py-3.5");

const TruthKnowledge = () => (
  <section className={KNOWLEDGE}>
    <h2 className="mb-[5px] font-serif text-lg font-semibold">Pełna prawda</h2>
    <p className={cn(MUTED, "leading-normal")}>
      Widok wszystkich kart z logu — tylko do oceny po fakcie. Przełącz na widok gracza, aby zobaczyć wyłącznie to, co
      on wiedział.
    </p>
  </section>
);

const UnseenGrid = ({ data, unseen }: { data: ReviewData; unseen: number[] }) => (
  <div className="mt-2.5 flex flex-wrap gap-2" title="Liczba nieznanych kopii każdej karty">
    {data.cards.map((_, card) => (
      <span
        key={card}
        className="inline-flex flex-col items-center gap-[3px] rounded-[9px] border border-line bg-background px-1.5 py-[5px]"
      >
        <CardFace card={card} cards={data.cards} size="sm" />
        <span className={cn("font-mono text-[11px] font-bold", SUIT_INK[card] ?? "")}>×{unseen[card] ?? 0}</span>
      </span>
    ))}
  </div>
);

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
  const unseen = projected.unseen ?? [];
  const other = projected.otherSeat;
  const hidden = projected.opponentHidden ?? { secret: false, discards: 0 };
  const totalUnseen = unseen.reduce((sum, count) => sum + count, 0);
  return (
    <section className={KNOWLEDGE}>
      <h2 className="mb-[5px] font-serif text-lg font-semibold">Co wiedział {names[selection]}</h2>
      <p className={cn(MUTED, "leading-normal")}>
        Nieznane karty: {totalUnseen} (ręka przeciwnika: {projected.handCounts[other]}, ukryty sekret:{" "}
        {hidden.secret ? 1 : 0}, odrzucone przeciwnika: {hidden.discards}, talia: {projected.deckRemaining}, pudełko:
        1).
      </p>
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
}) => {
  if (projected.truth) {
    return <TruthKnowledge />;
  }
  return <PlayerKnowledge projected={projected} selection={selection} data={data} names={names} />;
};
