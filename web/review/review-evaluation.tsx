import type { MessageKey } from "@/lib/i18n/messages-en.ts";
import { useT } from "@/lib/i18n/use-t.ts";
import type { Translate } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { cardName } from "../components/cards.tsx";
import { EYEBROW, MUTED, PANEL } from "./classes.ts";
import type { Decision, EvalEntry, GameAction, Move, Verdict } from "./types.ts";

const VERDICTS: Record<Verdict, MessageKey> = {
  best: "review.eval.verdict.best",
  neutral: "review.eval.verdict.neutral",
  worse: "review.eval.verdict.worse",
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

const actionLabel = (action: GameAction, t: Translate): string => {
  if (action.action === "secret") {
    return t("review.eval.action.secret", { card: cardName(t, action.card) });
  }
  if (action.action === "trade_off") {
    return t("review.eval.action.trade", {
      cards: action.cards.map((card) => cardName(t, card)).join(", "),
    });
  }
  if (action.action === "gift") {
    return t("review.eval.action.gift", {
      cards: action.cards.map((card) => cardName(t, card)).join(", "),
    });
  }
  const groups = action.groups
    .map((group) => `[${group.map((card) => cardName(t, card)).join(", ")}]`)
    .join(t("review.action.join"));
  return t("review.eval.action.competition", { groups });
};

const moveLabel = (move: Move, t: Translate): string => {
  if (move.action) {
    return actionLabel(move.action, t);
  }
  const cards = (move.cards ?? []).map((card) => cardName(t, card)).join(", ");
  return t("review.eval.choice", { n: move.choice + 1, cards });
};

const percent = (value: number): string => `${(value * 100).toFixed(1)}%`;

const signed = (value: number, t: Translate): string =>
  t("review.eval.pp", { value: `${value > 0 ? "+" : ""}${value.toFixed(1)}` });

const EvalHead = ({ decision, verdict }: { decision: Decision; verdict: string }) => {
  const t = useT();
  return (
    <div className="mb-2.5 flex flex-wrap items-start justify-between gap-2.5">
      <div>
        <span className={EYEBROW}>{t("review.eval.eyebrow", { step: decision.step_index })}</span>
        <h2 className="font-serif text-[19px] font-semibold">{t("review.eval.title")}</h2>
      </div>
      <span className={cn("rounded-full px-2.5 py-[5px] text-[11px] font-bold", VERDICT_BADGE[decision.verdict])}>
        {verdict}
      </span>
    </div>
  );
};

const EvalStats = ({ decision }: { decision: Decision }) => {
  const t = useT();
  return (
    <div className="grid grid-cols-3 gap-[9px] max-[700px]:grid-cols-1">
      <div className={STAT}>
        <span className={STAT_LABEL}>{t("review.eval.actual")}</span>
        <strong className={STAT_VALUE}>{percent(decision.actual_win_probability)}</strong>
        <span className={MOVE}>{moveLabel(decision.actual_move, t)}</span>
      </div>
      <div className={STAT}>
        <span className={STAT_LABEL}>{t("review.eval.best")}</span>
        <strong className={STAT_VALUE}>{percent(decision.best_win_probability)}</strong>
        <span className={MOVE}>{moveLabel(decision.best_move, t)}</span>
      </div>
      <div className={STAT}>
        <span className={STAT_LABEL}>{t("review.eval.delta")}</span>
        <strong className={STAT_VALUE}>{signed(decision.delta_pp, t)}</strong>
        <span className={MOVE}>{t("review.eval.stderr", { value: decision.paired_stderr_pp.toFixed(1) })}</span>
      </div>
    </div>
  );
};

const EvalTop = ({ decision, top }: { decision: Decision; top: EvalEntry[] }) => {
  const t = useT();
  return (
    <details className="mt-[9px] text-xs">
      <summary className="cursor-pointer font-semibold text-primary">{t("review.eval.details")}</summary>
      <ul className="my-2 flex list-none flex-col gap-1 p-0">
        {top.map((entry, index) => (
          <li key={index} className="flex justify-between gap-3 rounded-[7px] bg-raised px-[7px] py-1">
            <span>{moveLabel(entry.move, t)}</span>
            <strong className="flex-none font-mono">{percent(entry.win_probability)}</strong>
          </li>
        ))}
      </ul>
      <p className={MUTED}>
        {t("review.eval.average", {
          avg: percent(decision.average_win_probability),
          vs: signed(decision.vs_average_pp, t),
          samples: decision.samples,
          rollouts: decision.rollouts,
          candidates: decision.candidates,
        })}
      </p>
    </details>
  );
};

export const Evaluation = ({ decision }: { decision: Decision | undefined }) => {
  const t = useT();
  if (!decision) {
    return null;
  }
  const verdictKey = VERDICTS[decision.verdict];
  const verdict = verdictKey === undefined ? decision.verdict : t(verdictKey);
  const top = (decision.top ?? []).slice(0, 5);
  return (
    <section
      className={cn(PANEL, "border-l-[5px] px-[18px] py-3.5", VERDICT_EDGE[decision.verdict] ?? "border-l-text-2")}
    >
      <EvalHead decision={decision} verdict={verdict} />
      <EvalStats decision={decision} />
      <EvalTop decision={decision} top={top} />
    </section>
  );
};
