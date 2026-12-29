import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { CARD_INFO, CardFace } from "../components/cards.tsx";
import type { CardInfo } from "../components/cards.tsx";
import type { BoxCandidate, BoxState, BoxView, Card, SessionSnapshot } from "./types.ts";
import { Panel, SectionTitle } from "./ui.tsx";

const boxEntry = (view: BoxView, card: Card): BoxCandidate | undefined =>
  view.candidates.find((candidate) => candidate.card === card);

const boxPercent = (view: BoxView, card: Card) => {
  const item = boxEntry(view, card);
  return item ? item.percent : 0;
};

const PercentCell = ({ value, title }: { value: number; title: string }) => (
  <span
    className={cn(
      "text-right font-mono text-[11.5px] tabular-nums",
      value === 100 ? "font-bold text-primary" : "text-text-2"
    )}
    title={title}
  >
    {value}%
  </span>
);

const BoxCardCell = ({ card, info }: { card: Card; info: CardInfo }) => {
  const t = useT();
  return (
    <span className="flex min-w-0 items-center gap-[7px]">
      <CardFace card={card} size="sm" />
      <span className="flex min-w-0 flex-col leading-[1.15]">
        <strong className="truncate text-[11.5px] font-semibold">{t(info.itemKey)}</strong>
        <small className="text-[9.5px] text-text-2">{t("debugger.box.pts", { value: info.value })}</small>
      </span>
    </span>
  );
};

const BoxRow = ({ box, card, info }: { box: BoxState; card: Card; info: CardInfo }) => {
  const t = useT();
  const bot = boxPercent(box.bot, card);
  const opponent = boxPercent(box.opponent, card);
  const botTitle = t("debugger.box.botTitle", {
    percent: bot,
    count: boxEntry(box.bot, card)?.count ?? 0,
    total: box.bot.total,
  });
  const oppTitle = t("debugger.box.oppTitle", {
    percent: opponent,
    count: boxEntry(box.opponent, card)?.count ?? 0,
    total: box.opponent.total,
  });
  return (
    <li
      className={cn(
        "grid grid-cols-[minmax(0,1fr)_54px_72px] items-center gap-1.5 border-t border-line py-1",
        bot === 0 && opponent === 0 && "opacity-[0.42]"
      )}
    >
      <BoxCardCell card={card} info={info} />
      <PercentCell value={bot} title={botTitle} />
      <PercentCell value={opponent} title={oppTitle} />
    </li>
  );
};

export const BoxPanel = ({ session }: { session: SessionSnapshot }) => {
  const t = useT();
  const { box } = session;
  return (
    <Panel className="p-4" aria-label={t("debugger.box.aria")} hidden>
      <SectionTitle title={t("debugger.box.aria")} hint={t("debugger.box.hint")} />
      <div className="grid grid-cols-[minmax(0,1fr)_54px_72px] items-center gap-1.5 pb-1.5 text-[9.5px] font-bold tracking-[0.08em] text-text-2 uppercase [&>:not(:first-child)]:text-right">
        <span>{t("debugger.box.col.card")}</span>
        <span>{t("common.bot")}</span>
        <span>{t("common.opponent")}</span>
      </div>
      <ol className="m-0 flex list-none flex-col p-0">
        {CARD_INFO.map((info, card) => (
          <BoxRow key={card} box={box} card={card} info={info} />
        ))}
      </ol>
    </Panel>
  );
};
