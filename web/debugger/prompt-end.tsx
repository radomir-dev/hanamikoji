import { Button } from "@/components/ui/button";

import type { PromptBodyProps, SessionSnapshot } from "./types.ts";
import { PromptActions, PromptLead } from "./ui.tsx";

const winnerTitle = (winner: number | null) => {
  if (winner === -1) {
    return "Remis";
  }
  return winner === 0 ? "Wygrywa przeciwnik" : "Wygrywa bot";
};

const winnerDetail = (session: SessionSnapshot) => {
  const { winner } = session;
  if (winner === -1) {
    return "Nikt nie zdobył przewagi.";
  }
  if (winner === 0) {
    return "Przeciwnik zdobywa wymaganą przewagę.";
  }
  return `${session.bot.name} zdobywa wymaganą przewagę.`;
};

const ErrorPrompt = ({ session, handlers }: PromptBodyProps) => (
  <>
    <h2>Bot zgłosił błąd</h2>
    <PromptLead>Partia została zatrzymana. Poniżej znajduje się komunikat błędu.</PromptLead>
    <pre className="m-0 max-h-40 overflow-auto rounded-lg bg-danger-soft px-3 py-2.5 font-mono text-[11.5px] leading-normal [overflow-wrap:anywhere] break-words whitespace-pre-wrap text-ink-red">
      {session.error}
    </pre>
    <PromptActions>
      <Button onClick={handlers.handleNewGame}>Nowa gra</Button>
    </PromptActions>
  </>
);

export const EndPrompt = ({ session, handlers }: PromptBodyProps) => {
  if (session.phase === "error") {
    return <ErrorPrompt session={session} handlers={handlers} />;
  }
  return (
    <>
      <h2>Koniec gry — {winnerTitle(session.winner)}</h2>
      <PromptLead>
        {winnerDetail(session)} Wynik: {session.score[0]} : {session.score[1]} pkt, gejsze {session.geishas[0]} :{" "}
        {session.geishas[1]}.
      </PromptLead>
      <PromptActions>
        <Button onClick={handlers.handleNewGame}>Nowa gra</Button>
      </PromptActions>
    </>
  );
};
