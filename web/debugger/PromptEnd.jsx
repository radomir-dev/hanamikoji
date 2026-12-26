function winnerTitle(winner) {
  if (winner === -1) {
    return "Remis";
  }
  return winner === 0 ? "Wygrywa przeciwnik" : "Wygrywa bot";
}

function winnerDetail(session) {
  const { winner } = session;
  if (winner === -1) {
    return "Nikt nie zdobył przewagi.";
  }
  if (winner === 0) {
    return "Przeciwnik zdobywa wymaganą przewagę.";
  }
  return `${session.bot.name} zdobywa wymaganą przewagę.`;
}

function ErrorPrompt({ session, handlers }) {
  return (
    <>
      <h2>Bot zgłosił błąd</h2>
      <p className="prompt-lead">Partia została zatrzymana. Poniżej znajduje się komunikat błędu.</p>
      <pre className="error-box">{session.error}</pre>
      <div className="prompt-actions">
        <button type="button" className="primary" onClick={handlers.onNewGame}>
          Nowa gra
        </button>
      </div>
    </>
  );
}

export function EndPrompt({ session, handlers }) {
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
        <button type="button" className="primary" onClick={handlers.onNewGame}>
          Nowa gra
        </button>
      </div>
    </>
  );
}
