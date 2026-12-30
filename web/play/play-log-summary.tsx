import { buttonVariants } from "@/components/ui/button";
import { useT } from "@/lib/i18n/use-t.ts";

import { logMessage, usePlayedLog, winnerTitle } from "./play-end.tsx";
import { scoreLine, winReason } from "./play-prompts.tsx";
import type { PlaySnapshot } from "./types.ts";

const SummaryLinks = ({ snapshot }: { snapshot: PlaySnapshot }) => {
  const t = useT();
  const { log } = snapshot;
  if (log === null) {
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
      {import.meta.env.VITE_PUBLIC === "1" ? null : (
        <a className={buttonVariants({ variant: "outline", size: "sm" })} href={log.review_url}>
          {t("play.log.openReview")}
        </a>
      )}
    </div>
  );
};

export const PlayLogSummary = ({ snapshot }: { snapshot: PlaySnapshot }) => {
  const t = useT();
  const error = usePlayedLog(snapshot.log);
  const isError = snapshot.phase === "error";
  const title = isError ? t("common.botErrorTitle") : t("play.gameover.title", { winner: winnerTitle(snapshot, t) });
  const lead = isError ? (snapshot.error ?? "") : `${scoreLine(snapshot, t)} ${winReason(snapshot, t)}`.trim();
  const logText = logMessage(snapshot.log, snapshot.mode, t);
  return (
    <div className="mb-3 rounded-xl border border-line bg-raised p-3">
      <h3 className="m-0 font-serif text-base font-semibold">{title}</h3>
      <p className="mt-1 mb-0 text-[12px] leading-snug text-text-2">{lead}</p>
      {logText === "" ? null : (
        <p className="mt-1.5 mb-0 rounded-lg bg-accent-soft px-2 py-1.5 text-[11.5px] leading-snug text-foreground">
          {logText}
        </p>
      )}
      {error === "" ? null : (
        <p
          className="mt-1.5 mb-0 rounded-lg bg-danger-soft px-2 py-1.5 text-[11.5px] leading-snug text-ink-red"
          role="alert"
        >
          {error}
        </p>
      )}
      <SummaryLinks snapshot={snapshot} />
    </div>
  );
};
