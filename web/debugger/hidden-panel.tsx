import { useLocale } from "@/lib/i18n/locale.ts";
import type { MessageKey } from "@/lib/i18n/messages-en.ts";
import { pluralForm } from "@/lib/i18n/plural.ts";
import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { CARD_INFO, CardFace, cardName } from "../components/cards.tsx";
import type { Card, HiddenGroup as HiddenGroupData, HiddenStats, SessionSnapshot } from "./types.ts";
import { Panel, SectionTitle } from "./ui.tsx";

const GROUP_LABELS: Record<string, MessageKey> = {
  hand: "debugger.hidden.group.hand",
  secret: "debugger.hidden.group.secret",
  discards: "debugger.hidden.group.discards",
  deck: "debugger.hidden.group.deck",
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
  const t = useT();
  const expected = group.expected[card];
  const probability = group.probabilities[card] ?? 0;
  if (expected === undefined || expected === 0) {
    return <PlaceholderChip card={card} />;
  }
  const value = group.capacity === 1 ? `${Math.round(probability * 100)}%` : expected.toFixed(1);
  const title = t("debugger.hidden.chipTitle", {
    card: cardName(t, card),
    prob: (probability * 100).toFixed(1),
    expected: expected.toFixed(2),
  });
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

const HiddenGroupHeader = ({ label, count }: { label: string; count: string }) => (
  <div className="mb-1.5 flex items-baseline justify-between gap-2 text-[11.5px]">
    <strong className="font-bold">{label}</strong>
    <span className="font-mono text-[10px] whitespace-nowrap text-text-2">{count}</span>
  </div>
);

const HiddenGroup = ({ group }: { group: HiddenGroupData }) => {
  const t = useT();
  const { locale } = useLocale();
  const groupLabelKey = GROUP_LABELS[group.key];
  const label = groupLabelKey === undefined ? group.key : t(groupLabelKey);
  const count = t(`common.cards.${pluralForm(locale, group.capacity)}`, { count: group.capacity });
  const order = CARD_INFO.map((_, card) => card).toSorted(
    (a, b) => (group.expected[b] ?? 0) - (group.expected[a] ?? 0)
  );
  return (
    <div
      className={cn("rounded-[10px] border border-line bg-raised px-2 py-2", group.capacity === 0 && "opacity-[0.65]")}
    >
      <HiddenGroupHeader label={label} count={count} />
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
  const t = useT();
  const hidden: HiddenStats | null = session.hidden;
  const total = hidden === null ? "—" : t("debugger.hidden.total", { count: hidden.total });
  return (
    <Panel className="p-4">
      <SectionTitle title={t("debugger.hidden.title")} hint={total} />
      <p className="-mt-1 mb-2.5 text-[11px] leading-normal text-text-2">
        {t("debugger.hidden.leadBefore")}
        <span className="whitespace-nowrap">{t("debugger.hidden.leadTerm")}</span>
        {t("debugger.hidden.leadAfter")}
      </p>
      <div className="flex flex-col gap-2">
        {groupsFor(hidden).map((group) => (
          <HiddenGroup key={group.key} group={group} />
        ))}
      </div>
    </Panel>
  );
};
