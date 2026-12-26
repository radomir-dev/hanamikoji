import { cn } from "@/lib/utils";

import { cardName } from "../components/cards.tsx";
import { EYEBROW, MUTED, PANEL } from "./classes.ts";
import type { Decision, EvalEntry, GameAction, Move, ReviewData, Verdict } from "./types.ts";

const VERDICTS: Record<Verdict, string> = {
  best: "najlepszy z legalnych",
  neutral: "niepewny — nie odróżnialny od najlepszego",
  worse: "oddalił od zwycięstwa",
};

const VERDICT_EDGE: Record<Verdict, string> = {
  best: "border-l-suit-ink-5",
  neutral: "border-l-text-2",
  worse: "border-l-ink-red",
};

const VERDICT_BADGE: Record<Verdict, string> = {
  best: "bg-success-soft text-suit-ink-5",
  neutral: "bg-raised text-foreground",
  worse: "bg-danger-soft text-ink-red",
};

const STAT = "flex flex-col gap-[3px] rounded-[10px] bg-raised px-[11px] py-[9px]";
const STAT_LABEL = "text-[9.5px] font-bold tracking-[0.08em] text-text-2 uppercase";
const STAT_VALUE = "font-serif text-[22px] leading-[1.1]";
const MOVE = "text-[11.5px] leading-[1.35] text-text-2 [overflow-wrap:anywhere]";

const actionLabel = (action: GameAction, data: ReviewData): string => {
  const { cards } = data;
  if (action.action === "secret") {
    return `Sekret: ${cardName(action.card, cards)}`;
  }
  if (action.action === "trade_off") {
    return `Eliminacja: ${action.cards.map((card) => cardName(card, cards)).join(", ")}`;
  }
  if (action.action === "gift") {
    return `Kompromis: ${action.cards.map((card) => cardName(card, cards)).join(", ")}`;
  }
  const groups = action.groups
    .map((group) => `[${group.map((card) => cardName(card, cards)).join(", ")}]`)
    .join(" albo ");
  return `Podwójny Podarunek: ${groups}`;
};

const moveLabel = (move: Move, data: ReviewData): string => {
  if (move.action) {
    return actionLabel(move.action, data);
  }
  const cards = (move.cards ?? []).map((card) => cardName(card, data.cards)).join(", ");
  return `wybór ${move.choice + 1}: ${cards}`;
};

const percent = (value: number): string => `${(value * 100).toFixed(1)}%`;

const signed = (value: number): string => `${value > 0 ? "+" : ""}${value.toFixed(1)} p.p.`;

const EvalHead = ({ decision, verdict }: { decision: Decision; verdict: string }) => (
  <div className="mb-2.5 flex flex-wrap items-start justify-between gap-2.5">
    <div>
      <span className={EYEBROW}>Ewaluator · krok {decision.step_index}</span>
      <h2 className="font-serif text-[19px] font-semibold">Ocena ruchu</h2>
    </div>
    <span className={cn("rounded-full px-2.5 py-[5px] text-[11px] font-bold", VERDICT_BADGE[decision.verdict])}>
      {verdict}
    </span>
  </div>
);

const EvalStats = ({ decision, data }: { decision: Decision; data: ReviewData }) => (
  <div className="grid grid-cols-3 gap-[9px] max-[700px]:grid-cols-1">
    <div className={STAT}>
      <span className={STAT_LABEL}>Ruch faktyczny</span>
      <strong className={STAT_VALUE}>{percent(decision.actual_win_probability)}</strong>
      <span className={MOVE}>{moveLabel(decision.actual_move, data)}</span>
    </div>
    <div className={STAT}>
      <span className={STAT_LABEL}>Najlepszy znaleziony</span>
      <strong className={STAT_VALUE}>{percent(decision.best_win_probability)}</strong>
      <span className={MOVE}>{moveLabel(decision.best_move, data)}</span>
    </div>
    <div className={STAT}>
      <span className={STAT_LABEL}>Różnica</span>
      <strong className={STAT_VALUE}>{signed(decision.delta_pp)}</strong>
      <span className={MOVE}>±{decision.paired_stderr_pp.toFixed(1)} p.p. (błąd pary)</span>
    </div>
  </div>
);

const EvalTop = ({ decision, data, top }: { decision: Decision; data: ReviewData; top: EvalEntry[] }) => (
  <details className="mt-[9px] text-xs">
    <summary className="cursor-pointer font-semibold text-primary">Pozostałe najlepsze ruchy i szczegóły</summary>
    <ul className="my-2 flex list-none flex-col gap-1 p-0">
      {top.map((entry, index) => (
        <li key={index} className="flex justify-between gap-3 rounded-[7px] bg-raised px-[7px] py-1">
          <span>{moveLabel(entry.move, data)}</span>
          <strong className="flex-none font-mono">{percent(entry.win_probability)}</strong>
        </li>
      ))}
    </ul>
    <p className={MUTED}>
      Średnia z legalnych ruchów: {percent(decision.average_win_probability)} (faktyczny{" "}
      {signed(decision.vs_average_pp)}). Monte Carlo: {decision.samples} światów × {decision.rollouts} losowych
      rozegrań, {decision.candidates} legalnych ruchów. To szacunek, nie dowód gwarantowanej wygranej.
    </p>
  </details>
);

export const Evaluation = ({ decision, data }: { decision: Decision | undefined; data: ReviewData }) => {
  if (!decision) {
    return null;
  }
  const verdict = VERDICTS[decision.verdict] || decision.verdict;
  const top = (decision.top ?? []).slice(0, 5);
  return (
    <section
      className={cn(PANEL, "border-l-[5px] px-[18px] py-3.5", VERDICT_EDGE[decision.verdict] ?? "border-l-text-2")}
    >
      <EvalHead decision={decision} verdict={verdict} />
      <EvalStats decision={decision} data={data} />
      <EvalTop decision={decision} data={data} top={top} />
    </section>
  );
};
