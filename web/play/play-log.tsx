import { useEffect, useState } from "react";

import { useT } from "@/lib/i18n/use-t.ts";
import type { Translate } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { CardFace, ACTIONS } from "../components/cards.tsx";
import { PlayLogSummary } from "./play-log-summary.tsx";
import type { PlayHistoryEntry, PlayRoundHistory, PlaySnapshot } from "./types.ts";

const seatName = (t: Translate, snapshot: PlaySnapshot, seat: number): string => {
  if (seat === 0) {
    return snapshot.bot.name;
  }
  return snapshot.mode === "bots" ? (snapshot.opponent?.name ?? t("common.bot")) : t("common.you");
};

const KnownCards = ({ cards }: { cards: readonly (number | null)[] }) => (
  <span className="inline-flex shrink-0 gap-1">
    {cards.map((card, index) =>
      card === null ? (
        <span
          key={index}
          className="grid h-[27px] w-[18px] place-items-center rounded-[3px] border border-dashed border-line text-[10px] text-text-2"
        >
          ?
        </span>
      ) : (
        <CardFace key={index} card={card} size="sm" className="w-[18px] rounded-[3px]" />
      )
    )}
  </span>
);

const EntryCards = ({ entry }: { entry: PlayHistoryEntry }) => {
  if (entry.groups !== undefined) {
    return (
      <span className="inline-flex shrink-0 flex-nowrap gap-2">
        {entry.groups.map((group, index) => (
          <KnownCards key={index} cards={group} />
        ))}
      </span>
    );
  }
  return entry.cards === undefined ? null : <KnownCards cards={entry.cards} />;
};

interface LogItem {
  key: string;
  seat: number;
  label: string;
  cards: PlayHistoryEntry;
}

const chosenCards = (entry: PlayHistoryEntry): PlayHistoryEntry => {
  const choice = entry.choice ?? 0;
  if (entry.groups !== undefined) {
    return { ...entry, groups: undefined, cards: entry.groups[choice] };
  }
  return { ...entry, cards: [entry.cards?.[choice] ?? null] };
};

const toItems = (history: PlayHistoryEntry[], t: Translate): LogItem[] =>
  history.flatMap((entry, index) => {
    const offer = {
      key: `${index}`,
      seat: entry.seat,
      label: t(ACTIONS[entry.action].labelKey),
      cards: entry,
    };
    if (entry.choice === undefined || entry.choice === null) {
      return [offer];
    }
    const reply = {
      key: `${index}-reply`,
      seat: 1 - entry.seat,
      label: t("play.log.choice"),
      cards: chosenCards(entry),
    };
    return [offer, reply];
  });

const Bubble = ({ snapshot, item }: { snapshot: PlaySnapshot; item: LogItem }) => {
  const t = useT();
  return (
    <div
      className={cn(
        "flex max-w-[96%] min-w-0 items-center gap-2 px-2 py-1 text-[11px] leading-none",
        item.seat === 0
          ? "self-start rounded-[10px_10px_10px_3px] bg-raised"
          : "flex-row-reverse self-end rounded-[10px_10px_3px_10px] bg-primary/15 text-right"
      )}
    >
      <span className="min-w-0 flex-1 truncate">
        <strong>{seatName(t, snapshot, item.seat)}</strong> · {item.label}
      </span>
      <EntryCards entry={item.cards} />
    </div>
  );
};

const LogRow = ({ snapshot, item }: { snapshot: PlaySnapshot; item: LogItem }) => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setOpen(true);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <li
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
        open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
      )}
    >
      <div className="min-h-0 overflow-hidden">
        <div className="flex flex-col pb-1">
          <Bubble snapshot={snapshot} item={item} />
        </div>
      </div>
    </li>
  );
};

const RoundLog = ({ snapshot, round }: { snapshot: PlaySnapshot; round: PlayRoundHistory }) => {
  const t = useT();
  return (
    <section>
      <h3 className="mt-3 mb-1.5 text-[11px] font-bold tracking-[0.08em] text-text-2 uppercase">
        {t("play.log.round", { round: round.round })}
      </h3>
      {round.entries.length === 0 ? (
        <p className="m-0 text-xs text-text-2">{t("game.log.empty")}</p>
      ) : (
        <ol className="m-0 flex list-none flex-col p-0">
          {toItems(round.entries, t)
            .map((item) => <LogRow key={`${round.round}-${item.key}`} snapshot={snapshot} item={item} />)
            .toReversed()}
        </ol>
      )}
    </section>
  );
};

const RoundLogs = ({ snapshot, rounds }: { snapshot: PlaySnapshot; rounds: PlayRoundHistory[] }) => {
  const t = useT();
  if (rounds.length === 0) {
    return <p className="m-0 text-xs text-text-2">{t("game.log.empty")}</p>;
  }
  return rounds.toReversed().map((round) => <RoundLog key={round.round} snapshot={snapshot} round={round} />);
};

export const PlayLog = ({
  snapshot,
  revealed,
  variant = "sidebar",
}: {
  snapshot: PlaySnapshot;
  revealed: boolean;
  variant?: "sidebar" | "inline";
}) => {
  const t = useT();
  const rounds = revealed && snapshot.spectator !== null ? snapshot.spectator.match_history : snapshot.match_history;
  const showSummary = snapshot.mode === "bots" && (snapshot.phase === "game_over" || snapshot.phase === "error");
  return (
    <aside
      className={cn(
        "rounded-2xl border border-line bg-surface p-4 shadow-card max-md:p-2",
        variant === "sidebar"
          ? "max-h-[calc(100dvh-8rem)] overflow-y-auto max-md:hidden"
          : "flex max-h-[min(55dvh,460px)] min-h-0 flex-1 flex-col max-md:max-h-none"
      )}
    >
      <h2 className="mb-3 font-serif text-lg font-semibold max-md:mb-1 max-md:text-base">{t("play.log.match")}</h2>
      <div className={variant === "inline" ? "min-h-0 flex-1 overflow-y-auto pr-0.5" : undefined}>
        {showSummary ? <PlayLogSummary snapshot={snapshot} /> : null}
        <RoundLogs snapshot={snapshot} rounds={rounds} />
      </div>
    </aside>
  );
};
