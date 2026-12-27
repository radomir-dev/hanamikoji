import { cn } from "@/lib/utils";

import { CARD_INFO, CardFace, cardName } from "../components/cards.tsx";
import type { Card, HiddenGroup as HiddenGroupData, HiddenStats, SessionSnapshot } from "./types.ts";
import { Panel, SectionTitle } from "./ui.tsx";

const GROUP_LABELS: Record<string, string> = {
  hand: "Ręka przeciwnika",
  secret: "Sekret przeciwnika",
  discards: "Odrzucone przeciwnika",
  deck: "Talia",
};

const GROUP_KEYS = ["hand", "secret", "discards", "deck"];

const groupsFor = (hidden: HiddenStats | null): HiddenGroupData[] => {
  if (hidden === null) {
    return GROUP_KEYS.map((key) => ({ key, capacity: 0, expected: [], probabilities: [] }));
  }
  return hidden.groups.filter((group) => group.key !== "box");
};

const PlaceholderChip = ({ card }: { card: Card }) => (
  <span
    className="invisible inline-flex flex-col items-center gap-0.5 rounded-[7px] border border-line bg-surface px-1 py-0.5 font-mono text-[10.5px]"
    aria-hidden="true"
  >
    <CardFace card={card} size="sm" />
    <b>0.0</b>
  </span>
);

const HiddenChip = ({ card, group }: { card: Card; group: HiddenGroupData }) => {
  const expected = group.expected[card];
  const probability = group.probabilities[card] ?? 0;
  if (expected === undefined || expected === 0) {
    return <PlaceholderChip card={card} />;
  }
  const value = group.capacity === 1 ? `${Math.round(probability * 100)}%` : expected.toFixed(1);
  const title =
    `${cardName(card)}: ${(probability * 100).toFixed(1)}% szansy na choć jedną kartę ` +
    `w tej grupie, oczekiwane ${expected.toFixed(2)} szt.`;
  return (
    <span
      className="inline-flex flex-col items-center gap-0.5 rounded-[7px] border border-line bg-surface px-1 py-0.5 font-mono text-[10.5px]"
      style={{ opacity: Math.max(0.1, probability) }}
      title={title}
    >
      <CardFace card={card} size="sm" />
      <b className="font-bold text-foreground">{value}</b>
    </span>
  );
};

const HiddenGroup = ({ group }: { group: HiddenGroupData }) => {
  const groupLabel = GROUP_LABELS[group.key];
  const label = groupLabel === undefined || groupLabel === "" ? group.key : groupLabel;
  const count = `${group.capacity} ${group.capacity === 1 ? "karta" : "karty"}`;
  const order = CARD_INFO.map((_, card) => card).toSorted(
    (a, b) => (group.expected[b] ?? 0) - (group.expected[a] ?? 0)
  );
  return (
    <div
      className={cn("rounded-[10px] border border-line bg-raised px-2 py-2", group.capacity === 0 && "opacity-[0.65]")}
    >
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-[11.5px]">
        <strong className="font-bold">{label}</strong>
        <span className="font-mono text-[10px] whitespace-nowrap text-text-2">{count}</span>
      </div>
      <div className="grid grid-cols-7 items-end gap-1">
        {order.map((card) =>
          group.capacity === 0 && card === 0 ? (
            <span key={card} className="self-center text-text-2 opacity-[0.65]">
              —
            </span>
          ) : (
            <HiddenChip key={card} card={card} group={group} />
          )
        )}
      </div>
    </div>
  );
};

export const HiddenPanel = ({ session }: { session: SessionSnapshot }) => {
  const hidden: HiddenStats | null = session.hidden;
  const total = hidden === null ? "—" : `${hidden.total} nieznanych`;
  return (
    <Panel className="p-4">
      <SectionTitle title="Ukryte karty bota" hint={total} />
      <p className="-mt-1 mb-2.5 text-[11px] leading-normal text-text-2">
        Rozkład równomierny względem wiedzy bota. Dla grup 1-kartowych procent, dla pozostałych oczekiwana liczba kart.
      </p>
      <div className="flex flex-col gap-2">
        {groupsFor(hidden).map((group) => (
          <HiddenGroup key={group.key} group={group} />
        ))}
      </div>
    </Panel>
  );
};
