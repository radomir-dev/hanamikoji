import type { PromptBodyProps, SessionSnapshot } from "./types.ts";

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
    <p className="prompt-lead">Partia została zatrzymana. Poniżej znajduje się komunikat błędu.</p>
    <pre className="error-box">{session.error}</pre>
    <div className="prompt-actions">
      <button type="button" className="primary" onClick={handlers.handleNewGame}>
        Nowa gra
      </button>
    </div>
  </>
);

export const EndPrompt = ({ session, handlers }: PromptBodyProps) => {
  if (session.phase === "error") {
    return <ErrorPrompt session={session} handlers={handlers} />;
  }
  return (
    <>
      <h2>Koniec gry — {winnerTitle(session.winner)}</h2>
      <p className="prompt-lead">
        {winnerDetail(session)} Wynik: {session.score[0]} : {session.score[1]} pkt, gejsze {session.geishas[0]} :{" "}
        {session.geishas[1]}.
      </p>
      <div className="prompt-actions">
        <button type="button" className="primary" onClick={handlers.handleNewGame}>
          Nowa gra
        </button>
      </div>
    </>
  );
};
