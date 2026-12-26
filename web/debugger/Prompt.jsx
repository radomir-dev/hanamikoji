import { ACTIONS, ACTION_ORDER, CardFace, cardName } from "../components/cards.jsx";

function PoolCard({ card, badge, disabled, title, onClick }) {
  return (
    <button type="button" className="pool-card" disabled={disabled} title={title} onClick={onClick}>
      <CardFace card={card} />
      {badge ? <span className="pool-count">{badge}</span> : null}
    </button>
  );
}

function RemoveSlots({ cards, slots, offset, onRemove }) {
  return Array.from({ length: slots }, (_, index) => {
    if (index >= cards.length) return <span key={index} className="slot empty-slot" aria-hidden="true" />;
    return (
      <button
        key={index}
        type="button"
        className="slot filled"
        title="Usuń kartę"
        onClick={() => onRemove(index + offset)}
      >
        <CardFace card={cards[index]} tiny />
        <span className="slot-x">×</span>
      </button>
    );
  });
}

function DrawPrompt({ session, ui, handlers }) {
  const counts = Array(7).fill(0);
  session.hands.human.forEach((card) => {
    counts[card] += 1;
  });
  const picked = Number.isInteger(ui.drawChoice) && counts[ui.drawChoice] > 0 ? ui.drawChoice : null;
  return (
    <>
      <h2>Dobierz kartę</h2>
      <div className="draw-grid">
        {counts.map((count, card) =>
          count > 0 ? (
            <button
              key={card}
              type="button"
              className={`draw-card${picked === card ? " selected" : ""}`}
              aria-pressed={picked === card}
              title={`Bot dobiera kartę: ${cardName(card)}`}
              onClick={() => handlers.onDrawCard(card)}
            >
              <CardFace card={card} />
            </button>
          ) : null,
        )}
      </div>
      <div className="prompt-actions">
        <button type="button" className="primary" disabled={picked === null} onClick={handlers.onConfirmDraw}>
          Zatwierdź
        </button>
      </div>
    </>
  );
}

function HumanActionPrompt({ session, ui, handlers }) {
  const used = new Set(session.used.human);
  const actionName =
    ACTIONS[ui.selectedAction] && session.available_actions.includes(ui.selectedAction)
      ? ui.selectedAction
      : ACTION_ORDER.find((name) => session.available_actions.includes(name)) || null;
  const selected = ui.selectedCards;
  const counts = Array(7).fill(0);
  session.hands.human.forEach((card) => {
    counts[card] += 1;
  });
  const picked = Array(7).fill(0);
  selected.forEach((card) => {
    picked[card] += 1;
  });
  if (!actionName) {
    return (
      <>
        <h2>Tura przeciwnika</h2>
        <p className="prompt-lead">Wszystkie akcje w tej rundzie są już użyte.</p>
      </>
    );
  }
  const needs = ACTIONS[actionName].needs;
  const optionalHidden = actionName === "secret" || actionName === "trade_off";
  const ready = selected.length === needs || (optionalHidden && selected.length === 0);
  const selectionBox =
    actionName === "competition" ? (
      <div className="comp-groups">
        <div className="group-box">
          <span className="group-title">Grupa A</span>
          <div className="group-slots">
            <RemoveSlots cards={selected.slice(0, 2)} slots={2} offset={0} onRemove={handlers.onRemoveSelected} />
          </div>
        </div>
        <div className="group-box">
          <span className="group-title">Grupa B</span>
          <div className="group-slots">
            <RemoveSlots cards={selected.slice(2, 4)} slots={2} offset={2} onRemove={handlers.onRemoveSelected} />
          </div>
        </div>
      </div>
    ) : (
      <div className="selected-row">
        <RemoveSlots cards={selected} slots={needs} offset={0} onRemove={handlers.onRemoveSelected} />
      </div>
    );
  return (
    <>
      <div className="prompt-head">
        <h2>Tura przeciwnika</h2>
        <span className="counter">
          {selected.length} / {needs} kart
        </span>
      </div>
      <div className="action-body">
        <div className="action-top">
          <div className="action-tabs">
            {ACTION_ORDER.map((name, index) => {
              const info = ACTIONS[name];
              const disabled = used.has(name) || !session.available_actions.includes(name);
              const selectedTab = name === actionName;
              const tileAction = name === "trade_off" ? "discard" : name;
              return (
                <button
                  key={name}
                  type="button"
                  className={`action-tile${selectedTab ? " active" : ""}`}
                  disabled={disabled}
                  aria-pressed={selectedTab}
                  aria-label={info.label}
                  title={info.label}
                  onClick={() => handlers.onPickAction(name)}
                >
                  <span className="tile" data-action={tileAction} data-player="opp" data-used={disabled}>
                    <b>{index + 1}</b>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="action-selection">{selectionBox}</div>
        </div>
        <div className="action-deck">
          <div className="pool-grid">
            {counts.map((count, card) => {
              const left = count - picked[card];
              if (count === 0) return null;
              const disabled = left <= 0 || selected.length >= needs;
              return (
                <PoolCard
                  key={card}
                  card={card}
                  badge={`zostało ${left}`}
                  disabled={disabled}
                  title={`Dodaj do akcji: ${cardName(card)}`}
                  onClick={() => handlers.onAddCard(card)}
                />
              );
            })}
          </div>
        </div>
      </div>
      <div className="prompt-actions">
        <button type="button" className="ghost" disabled={!selected.length} onClick={handlers.onClearSelection}>
          Wyczyść
        </button>
        <button type="button" className="primary" disabled={!ready} onClick={handlers.onSubmitAction}>
          Wykonaj: {ACTIONS[actionName].label}
        </button>
      </div>
    </>
  );
}

function RevealPrompt({ session, handlers }) {
  const counts = Array(7).fill(0);
  session.hands.human.forEach((card) => {
    counts[card] += 1;
  });
  return (
    <>
      <h2>Ujawnij Sekret przeciwnika</h2>
      <p className="prompt-lead">
        Sekret był zagrany jako zakryta karta. Wybierz kartę z pozostałej puli, która była ukryta — bot podejmował
        decyzje, nie znając jej.
      </p>
      <div className="pool-grid">
        {counts.map((count, card) =>
          count > 0 ? (
            <PoolCard
              key={card}
              card={card}
              badge={`×${count}`}
              title={`Ujawnij jako Sekret: ${cardName(card)}`}
              onClick={() => handlers.onRevealCard(card)}
            />
          ) : null,
        )}
      </div>
    </>
  );
}

function OfferPrompt({ session, ui, handlers }) {
  const pending = session.pending;
  const choice = Number.isInteger(ui.offerChoice) ? ui.offerChoice : null;
  const isGift = pending.kind === "gift";
  const title = isGift
    ? "Bot oferuje Kompromis - Co wybiera przeciwnik?"
    : "Bot oferuje Podwójny Podarunek - co wybiera przeciwnik?";
  return (
    <>
      <h2>{title}</h2>
      <div className="offer-row">
        {isGift
          ? pending.cards.map((card, index) => (
              <button
                key={index}
                type="button"
                className={`offer-button${index === choice ? " selected" : ""}`}
                aria-pressed={index === choice}
                title="Przyjmij tę kartę"
                onClick={() => handlers.onPickOffer(index)}
              >
                <CardFace card={card} />
                <span>Wybierz</span>
              </button>
            ))
          : pending.groups.map((group, index) => (
              <button
                key={index}
                type="button"
                className={`offer-button group-offer${index === choice ? " selected" : ""}`}
                aria-pressed={index === choice}
                title="Przyjmij tę grupę"
                onClick={() => handlers.onPickOffer(index)}
              >
                <span className="offer-group">
                  {group.map((card, i) => (
                    <CardFace key={i} card={card} tiny />
                  ))}
                </span>
                <span>Grupa {index === 0 ? "A" : "B"}</span>
              </button>
            ))}
      </div>
      <div className="prompt-actions">
        <button type="button" className="primary" disabled={choice === null} onClick={handlers.onConfirmOffer}>
          Zatwierdź
        </button>
      </div>
    </>
  );
}

function EndPrompt({ session, handlers }) {
  if (session.phase === "error") {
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
  const winner = session.winner;
  const title = winner === -1 ? "Remis" : winner === 0 ? "Wygrywa przeciwnik" : "Wygrywa bot";
  const detail =
    winner === -1
      ? "Nikt nie zdobył przewagi."
      : winner === 0
        ? "Przeciwnik zdobywa wymaganą przewagę."
        : `${session.bot.name} zdobywa wymaganą przewagę.`;
  return (
    <>
      <h2>Koniec gry — {title}</h2>
      <p className="prompt-lead">
        {detail} Wynik: {session.score[0]} : {session.score[1]} pkt, gejsze {session.geishas[0]} : {session.geishas[1]}.
      </p>
      <div className="prompt-actions">
        <button type="button" className="primary" onClick={handlers.onNewGame}>
          Nowa gra
        </button>
      </div>
    </>
  );
}

export function Prompt({ session, ui, handlers }) {
  if (ui.busy) {
    return (
      <section className="prompt busy">
        <span className="spinner" aria-hidden="true" />
        <p>{ui.busyText || "Bot myśli…"}</p>
      </section>
    );
  }
  let content;
  let extraClass = "";
  if (session.phase === "bot_draw") {
    content = <DrawPrompt session={session} ui={ui} handlers={handlers} />;
    extraClass = " draw-prompt";
  } else if (session.phase === "bot_action") {
    content = (
      <>
        <h2>Bot gotowy do policzenia ruchu</h2>
        <p className="prompt-lead">Dobrana karta jest już w ręce bota. Zatwierdź, aby bot policzył swoją akcję.</p>
        <div className="prompt-actions">
          <button type="button" className="ghost" disabled={!session.can_undo} onClick={handlers.onUndo}>
            Cofnij
          </button>
          <button type="button" className="primary" onClick={handlers.onCalculateBot}>
            Policz ruch bota
          </button>
        </div>
      </>
    );
  } else if (session.phase === "human_action") {
    content = <HumanActionPrompt session={session} ui={ui} handlers={handlers} />;
    extraClass = " action-prompt";
  } else if (session.phase === "human_choice") content = <OfferPrompt session={session} ui={ui} handlers={handlers} />;
  else if (session.phase === "reveal_secret") content = <RevealPrompt session={session} handlers={handlers} />;
  else if (session.phase === "game_over" || session.phase === "error") {
    content = <EndPrompt session={session} handlers={handlers} />;
    extraClass = " end-prompt";
  } else
    content = (
      <>
        <h2>Nowa runda</h2>
        <p className="prompt-lead">Wybierz rękę bota, aby kontynuować.</p>
      </>
    );
  return (
    <section className={`prompt${extraClass}`}>
      {session.notice ? (
        <p className="prompt-notice" role="status">
          {session.notice}
        </p>
      ) : null}
      {content}
      {ui.actionError ? (
        <p className="form-error" role="alert">
          {ui.actionError}
        </p>
      ) : null}
    </section>
  );
}
