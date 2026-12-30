import { useEffect, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { translateCurrent, useT } from "@/lib/i18n/use-t.ts";
import type { Translate } from "@/lib/i18n/use-t.ts";
import { add } from "@/review/log-store.ts";

import { Lead, scoreLine, winReason } from "./play-prompts.tsx";
import type { PlaySnapshot } from "./types.ts";

export const winnerTitle = (snapshot: PlaySnapshot, t: Translate): string => {
  const { winner } = snapshot;
  if (snapshot.mode === "bots") {
    if (winner === "human") {
      return t("play.winner.botMode", { name: snapshot.opponent?.name ?? t("common.bot") });
    }
    if (winner === "bot") {
      return t("play.winner.botMode", { name: snapshot.bot.name });
    }
    return t("common.draw");
  }
  if (winner === "human") {
    return t("play.winner.player");
  }
  if (winner === "bot") {
    return t("play.winner.bot");
  }
  return t("common.draw");
};

const LogActions = ({ snapshot, onNewGame }: { snapshot: PlaySnapshot; onNewGame: () => void }) => {
  const t = useT();
  const { log } = snapshot;
  return (
    <div className="mt-auto flex flex-wrap items-center justify-end gap-2.5 pt-1">
      {log === null || import.meta.env.VITE_PUBLIC === "1" ? null : (
        <>
          <a className={buttonVariants({ variant: "outline" })} href={log.download_url} download={log.file_name}>
            {t("play.log.download")}
          </a>
          <a className={buttonVariants({ variant: "outline" })} href={log.review_url}>
            {t("play.log.openReview")}
          </a>
        </>
      )}
      <Button onClick={onNewGame}>{t("common.newGame")}</Button>
    </div>
  );
};

const ErrorEnd = ({ snapshot, onNewGame }: { snapshot: PlaySnapshot; onNewGame: () => void }) => {
  const t = useT();
  return (
    <>
      <h2 className="font-serif text-xl leading-tight font-semibold">{t("common.botErrorTitle")}</h2>
      <Lead>{t("common.botErrorLead")}</Lead>
      <pre className="m-0 max-h-40 overflow-auto rounded-lg bg-danger-soft px-3 py-2.5 font-mono text-[11.5px] leading-normal [overflow-wrap:anywhere] break-words whitespace-pre-wrap text-ink-red">
        {snapshot.error}
      </pre>
      <div className="mt-auto flex min-h-10 items-center justify-end gap-2.5 pt-1">
        <Button onClick={onNewGame}>{t("common.newGame")}</Button>
      </div>
    </>
  );
};

export const logMessage = (log: PlaySnapshot["log"], mode: PlaySnapshot["mode"], t: Translate): string => {
  if (log === null || import.meta.env.VITE_PUBLIC === "1") {
    return "";
  }
  if (mode === "bots") {
    return t("play.log.saved");
  }
  return log.human_won ? t("play.log.winSaved") : t("play.log.saved");
};

const storePlayedLog = async (url: string): Promise<boolean> => {
  let raw: unknown;
  try {
    const response = await fetch(url);
    raw = response.ok ? await response.json() : undefined;
  } catch {
    return false;
  }
  return raw !== undefined && add(raw, "played").ok;
};

export const usePlayedLog = (log: PlaySnapshot["log"]): string => {
  const [error, setError] = useState("");
  const id = log?.id ?? "";
  const url = log?.download_url ?? "";
  useEffect(() => {
    let cancelled = false;
    const save = async () => {
      if (import.meta.env.VITE_PUBLIC === "1" || id === "" || url === "") {
        return;
      }
      const stored = await storePlayedLog(url);
      if (!cancelled && !stored) {
        setError(translateCurrent("review.logs.saveError"));
      }
    };
    void save();
    return () => {
      cancelled = true;
    };
  }, [id, url]);
  return error;
};

const GameOverEnd = ({ snapshot, onNewGame }: { snapshot: PlaySnapshot; onNewGame: () => void }) => {
  const t = useT();
  const logText = logMessage(snapshot.log, snapshot.mode, t);
  const error = usePlayedLog(snapshot.log);
  return (
    <>
      <h2 className="font-serif text-xl leading-tight font-semibold">
        {t("play.gameover.title", { winner: winnerTitle(snapshot, t) })}
      </h2>
      <Lead>
        {scoreLine(snapshot, t)} {winReason(snapshot, t)}
      </Lead>
      {logText === "" ? null : (
        <p className="m-0 rounded-lg bg-accent-soft px-3 py-2 text-[12.5px] leading-snug text-foreground">{logText}</p>
      )}
      {error === "" ? null : (
        <p className="m-0 rounded-lg bg-danger-soft px-3 py-2 text-[12.5px] leading-snug text-ink-red" role="alert">
          {error}
        </p>
      )}
      <LogActions snapshot={snapshot} onNewGame={onNewGame} />
    </>
  );
};

export const PlayEndPrompt = ({ snapshot, onNewGame }: { snapshot: PlaySnapshot; onNewGame: () => void }) =>
  snapshot.phase === "error" ? (
    <ErrorEnd snapshot={snapshot} onNewGame={onNewGame} />
  ) : (
    <GameOverEnd snapshot={snapshot} onNewGame={onNewGame} />
  );
