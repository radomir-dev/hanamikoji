import { Button, buttonVariants } from "@/components/ui/button";
import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { logMessage, usePlayedLog, winnerTitle } from "./play-end.tsx";
import { scoreLine, winReason } from "./play-prompts.tsx";
import type { PlaySnapshot } from "./types.ts";

const SummaryLinks = ({ snapshot }: { snapshot: PlaySnapshot }) => {
  const t = useT();
  const { log } = snapshot;
  if (log === null || import.meta.env.VITE_PUBLIC === "1") {
    return null;
  }
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      <a
        className={buttonVariants({ variant: "outline", size: "sm" })}
        href={log.download_url}
        download={log.file_name}
      >
        {t("play.log.download")}
      </a>
      <a className={buttonVariants({ variant: "outline", size: "sm" })} href={log.review_url}>
        {t("play.log.openReview")}
      </a>
    </div>
  );
};

const PublicPlayAgain = ({ onNewGame, compact }: { onNewGame?: () => void; compact: boolean }) => {
  const t = useT();
  if (import.meta.env.VITE_PUBLIC !== "1" || onNewGame === undefined) {
    return null;
  }
  return (
    <div className={cn("flex justify-end", compact ? "mt-1 short:mt-0 short:shrink-0" : "mt-2")}>
      <Button size={compact ? "sm" : "default"} onClick={onNewGame}>
        {t("play.playAgain")}
      </Button>
    </div>
  );
};

const SummaryHead = ({ title, lead, compact }: { title: string; lead: string; compact: boolean }) => (
  <div className={compact ? "min-w-0" : undefined}>
    <h3 className={compact ? "m-0 font-serif text-sm font-semibold" : "m-0 font-serif text-base font-semibold"}>
      {title}
    </h3>
    <p
      className={
        compact ? "m-0 text-[11px] leading-snug text-text-2" : "mt-1 mb-0 text-[12px] leading-snug text-text-2"
      }
    >
      {lead}
    </p>
  </div>
);

const SummaryNotices = ({ logText, error, compact }: { logText: string; error: string; compact: boolean }) => (
  <>
    {logText === "" ? null : (
      <p
        className={`${compact ? "m-0 text-[11px]" : "mt-1.5 mb-0 text-[11.5]"} rounded-lg bg-accent-soft px-2 py-1.5 leading-snug text-foreground`}
      >
        {logText}
      </p>
    )}
    {error === "" ? null : (
      <p
        className={`${compact ? "m-0 text-[11px]" : "mt-1.5 mb-0 text-[11.5px]"} rounded-lg bg-danger-soft px-2 py-1.5 leading-snug text-ink-red`}
        role="alert"
      >
        {error}
      </p>
    )}
  </>
);

export const PlayLogSummary = ({
  snapshot,
  onNewGame,
  compact = false,
}: {
  snapshot: PlaySnapshot;
  onNewGame?: () => void;
  compact?: boolean;
}) => {
  const t = useT();
  const error = usePlayedLog(snapshot.log);
  const isError = snapshot.phase === "error";
  const title = isError ? t("common.botErrorTitle") : t("play.gameover.title", { winner: winnerTitle(snapshot, t) });
  const lead = isError ? (snapshot.error ?? "") : `${scoreLine(snapshot, t)} ${winReason(snapshot, t)}`.trim();
  const logText = logMessage(snapshot.log, snapshot.mode, t);
  return (
    <div
      className={
        compact
          ? "w-full rounded-xl border border-line bg-raised p-2"
          : "mb-3 rounded-xl border border-line bg-raised p-3"
      }
    >
      <SummaryHead title={title} lead={lead} compact={compact} />
      <SummaryNotices logText={logText} error={error} compact={compact} />
      <SummaryLinks snapshot={snapshot} />
      <PublicPlayAgain onNewGame={onNewGame} compact={compact} />
    </div>
  );
};
