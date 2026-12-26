import { cn } from "@/lib/utils";

import { CARD_INFO, CardFace } from "../components/cards.tsx";
import type { BoxCandidate, BoxState, BoxView, Card, CardInfo, SessionSnapshot } from "./types.ts";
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

const BoxRow = ({ box, card, info }: { box: BoxState; card: Card; info: CardInfo }) => {
  const bot = boxPercent(box.bot, card);
  const opponent = boxPercent(box.opponent, card);
  const zero = bot === 0 && opponent === 0;
  const botEntry = boxEntry(box.bot, card);
  const oppEntry = boxEntry(box.opponent, card);
  const botTitle = `Bot: ${bot}% (${botEntry?.count ?? 0} z ${box.bot.total} nieznanych)`;
  const oppTitle = `Przeciwnik: ${opponent}% (${oppEntry?.count ?? 0} z ${box.opponent.total} nieznanych)`;
  return (
    <li
      className={cn(
        "grid grid-cols-[minmax(0,1fr)_54px_72px] items-center gap-1.5 border-t border-line py-1",
        zero && "opacity-[0.42]"
      )}
    >
      <span className="flex min-w-0 items-center gap-[7px]">
        <CardFace card={card} size="sm" />
        <span className="flex min-w-0 flex-col leading-[1.15]">
          <strong className="truncate text-[11.5px] font-semibold">{info.item}</strong>
          <small className="text-[9.5px] text-text-2">{info.value} pkt</small>
        </span>
      </span>
      <PercentCell value={bot} title={botTitle} />
      <PercentCell value={opponent} title={oppTitle} />
    </li>
  );
};

export const BoxPanel = ({ session }: { session: SessionSnapshot }) => {
  const { box } = session;
  return (
    <Panel className="p-4" aria-label="Spalona" hidden>
      <SectionTitle title="Spalona" hint="szansa z nieznanych kart" />
      <div className="grid grid-cols-[minmax(0,1fr)_54px_72px] items-center gap-1.5 pb-1.5 text-[9.5px] font-bold tracking-[0.08em] text-text-2 uppercase [&>:not(:first-child)]:text-right">
        <span>Karta</span>
        <span>Bot</span>
        <span>Przeciwnik</span>
      </div>
      <ol className="m-0 flex list-none flex-col p-0">
        {CARD_INFO.map((info, card) => (
          <BoxRow key={card} box={box} card={card} info={info} />
        ))}
      </ol>
    </Panel>
  );
};
