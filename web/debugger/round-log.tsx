import type { ReactNode } from "react";

import type { MessageKey } from "@/lib/i18n/messages-en.ts";
import { useT } from "@/lib/i18n/use-t.ts";
import type { Translate } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { ActionNode, LogSummaryNode, OfferChoiceNode, historyAction, offerOf } from "./round-log-nodes.tsx";
import type { HistoryEntry, LogEntry, Offer, SessionSnapshot } from "./types.ts";

const OWNER_LABEL: Record<number, MessageKey> = { 0: "common.opponent", 1: "common.bot" };

interface Decisions {
  botActions: LogEntry[];
  botResponses: LogEntry[];
}

const ActorChip = ({ seat }: { seat: number }) => {
  const t = useT();
  const labelKey = OWNER_LABEL[seat];
  return (
    <span
      className={cn(
        "inline-flex flex-[0_0_72px] items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold tracking-[0.04em] whitespace-nowrap uppercase",
        seat === 0 ? "bg-primary text-primary-foreground" : "bg-text-2 text-surface"
      )}
    >
      {labelKey === undefined ? seat : t(labelKey)}
    </span>
  );
};

const DecisionRow = ({
  seat,
  children,
  decision = null,
}: {
  seat: number;
  children: ReactNode;
  decision?: LogEntry | null;
}) => {
  const time =
    decision && decision.latency_ms !== null && decision.latency_ms !== undefined ? (
      <span className="ml-auto flex-none font-mono text-[10.5px] whitespace-nowrap text-text-2">
        {decision.latency_ms} ms
      </span>
    ) : null;
  return (
    <li
      className={cn(
        "rounded-[10px] border border-line bg-raised px-2 py-2",
        seat === 0 ? "border-l-4 border-l-primary" : "border-l-4 border-l-text-2"
      )}
    >
      <div className="flex min-w-0 items-start gap-2">
        <ActorChip seat={seat} />
        <div className="min-w-0 flex-1 basis-auto text-xs leading-[1.75]">{children}</div>
        {time}
      </div>
    </li>
  );
};

const botMoveRow = (key: string, entry: HistoryEntry, decision: LogEntry | null) => (
  <DecisionRow key={key} seat={1} decision={decision}>
    {decision ? <LogSummaryNode entry={decision} /> : <ActionNode action={historyAction(entry)} />}
  </DecisionRow>
);

const offerChoiceRow = (key: string, entry: HistoryEntry, offer: Offer, t: Translate) => (
  <DecisionRow key={key} seat={0}>
    {Number.isInteger(entry.choice) ? (
      <>
        <span className="font-semibold text-text-2">{t("debugger.log.chooses")}</span>{" "}
        <OfferChoiceNode offer={offer} choice={entry.choice ?? null} />
      </>
    ) : (
      <span className="text-text-2">{t("debugger.log.waiting")}</span>
    )}
  </DecisionRow>
);

const botSeatRows = (entry: HistoryEntry, index: number, decisions: Decisions, t: Translate) => {
  const decision = decisions.botActions.shift() ?? null;
  const rows: ReactNode[] = [botMoveRow(`h-${index}-a`, entry, decision)];
  const offer = offerOf(entry);
  if (offer) {
    rows.push(offerChoiceRow(`h-${index}-b`, entry, offer, t));
  }
  return rows;
};

interface BotOfferArgs {
  entry: HistoryEntry;
  offer: Offer;
  key: string;
  decisions: Decisions;
  t: Translate;
}

const botOfferRows = ({ entry, offer, key, decisions, t }: BotOfferArgs) => {
  const decision = decisions.botResponses.shift() ?? null;
  if (decision) {
    return (
      <DecisionRow key={key} seat={1} decision={decision}>
        <LogSummaryNode entry={decision} />
      </DecisionRow>
    );
  }
  if (Number.isInteger(entry.choice)) {
    return (
      <DecisionRow key={key} seat={1}>
        <LogSummaryNode entry={{ kind: "respond_offer", offer, result: entry.choice ?? null }} />
      </DecisionRow>
    );
  }
  return (
    <DecisionRow key={key} seat={1}>
      <span className="text-text-2">{t("debugger.log.waiting")}</span>
    </DecisionRow>
  );
};

const humanSeatRows = (entry: HistoryEntry, index: number, decisions: Decisions, t: Translate) => {
  const rows: ReactNode[] = [
    <DecisionRow key={`h-${index}-a`} seat={0}>
      <ActionNode action={historyAction(entry)} />
    </DecisionRow>,
  ];
  const offer = offerOf(entry);
  if (offer) {
    rows.push(botOfferRows({ entry, offer, key: `h-${index}-b`, decisions, t }));
  }
  return rows;
};

const historyEntryRows = (entry: HistoryEntry, index: number, decisions: Decisions, t: Translate): ReactNode[] => {
  if (entry.seat === 1) {
    return botSeatRows(entry, index, decisions, t);
  }
  return humanSeatRows(entry, index, decisions, t);
};

const pendingRows = (rows: ReactNode[], decisions: Decisions) => {
  for (const decision of [...decisions.botActions, ...decisions.botResponses]) {
    rows.push(
      <DecisionRow key={`d-${rows.length}`} seat={1} decision={decision}>
        <LogSummaryNode entry={decision} />
      </DecisionRow>
    );
  }
  return rows;
};

export const RoundLog = ({ session }: { session: SessionSnapshot }) => {
  const t = useT();
  const decisions: Decisions = {
    botActions: session.log.filter((entry) => entry.kind === "choose_action"),
    botResponses: session.log.filter((entry) => entry.kind === "respond_offer"),
  };
  const historyRows = session.history.flatMap((entry, index) => historyEntryRows(entry, index, decisions, t));
  const rows = pendingRows(historyRows, decisions);
  if (!rows.length) {
    return <p className="text-xs text-text-2">{t("game.log.empty")}</p>;
  }
  return <ol className="m-0 flex list-none flex-col gap-1.5 p-0">{rows.toReversed()}</ol>;
};
