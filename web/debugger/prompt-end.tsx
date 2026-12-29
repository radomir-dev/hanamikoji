import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/use-t.ts";
import type { Translate } from "@/lib/i18n/use-t.ts";

import type { PromptBodyProps, SessionSnapshot } from "./types.ts";
import { PromptActions, PromptLead } from "./ui.tsx";

const winnerTitle = (winner: number | null, t: Translate) => {
  if (winner === -1) {
    return t("common.draw");
  }
  return winner === 0 ? t("debugger.end.winOpponent") : t("debugger.end.winBot");
};

const winnerDetail = (session: SessionSnapshot, t: Translate) => {
  const { winner } = session;
  if (winner === -1) {
    return t("debugger.end.drawDetail");
  }
  if (winner === 0) {
    return t("debugger.end.oppDetail");
  }
  return t("debugger.end.botDetail", { name: session.bot.name });
};

const ErrorPrompt = ({ session, handlers }: PromptBodyProps) => {
  const t = useT();
  return (
    <>
      <h2>{t("common.botErrorTitle")}</h2>
      <PromptLead>{t("common.botErrorLead")}</PromptLead>
      <pre className="m-0 max-h-40 overflow-auto rounded-lg bg-danger-soft px-3 py-2.5 font-mono text-[11.5px] leading-normal [overflow-wrap:anywhere] break-words whitespace-pre-wrap text-ink-red">
        {session.error}
      </pre>
      <PromptActions>
        <Button onClick={handlers.handleNewGame}>{t("common.newGame")}</Button>
      </PromptActions>
    </>
  );
};

export const EndPrompt = ({ session, handlers }: PromptBodyProps) => {
  const t = useT();
  if (session.phase === "error") {
    return <ErrorPrompt session={session} handlers={handlers} />;
  }
  return (
    <>
      <h2>{t("debugger.end.title", { winner: winnerTitle(session.winner, t) })}</h2>
      <PromptLead>
        {winnerDetail(session, t)}{" "}
        {t("debugger.end.score", {
          human: session.score[0],
          bot: session.score[1],
          geishasHuman: session.geishas[0],
          geishasBot: session.geishas[1],
        })}
      </PromptLead>
      <PromptActions>
        <Button onClick={handlers.handleNewGame}>{t("common.newGame")}</Button>
      </PromptActions>
    </>
  );
};
