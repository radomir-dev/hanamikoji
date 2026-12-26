import { CARD_COUNTS, CARD_INFO, CardFace } from "../components/cards.jsx";

function chosenCounts(hand) {
  const counts = Array(7).fill(0);
  hand.forEach((card) => {
    counts[card] += 1;
  });
  return counts;
}

function HandSlots({ hand, onRemove }) {
  return (
    <div className="hand-slots">
      {Array.from({ length: 6 }, (_, index) => {
        if (index >= hand.length) return <span key={index} className="slot empty-slot" aria-hidden="true" />;
        const info = CARD_INFO[hand[index]];
        return (
          <button
            key={index}
            type="button"
            className="slot filled"
            title="Usuń kartę z ręki bota"
            aria-label={`Usuń: ${info.color} gejsza, ${info.item}, ${info.value} pkt`}
            onClick={() => onRemove(index)}
          >
            <CardFace card={hand[index]} />
            <span className="slot-x">×</span>
          </button>
        );
      })}
    </div>
  );
}

function Picker({ hand, onAdd }) {
  const counts = chosenCounts(hand);
  return (
    <div className="card-picker">
      {CARD_COUNTS.map((total, card) => {
        const left = total - counts[card];
        const disabled = left <= 0 || hand.length >= 6;
        const info = CARD_INFO[card];
        return (
          <button
            key={card}
            type="button"
            className={`card-choice card-${card}`}
            disabled={disabled}
            title={left > 0 ? `Dodaj: ${info.color} gejsza, ${info.item}` : "Brak dostępnych kopii"}
            onClick={() => onAdd(card)}
          >
            <CardFace card={card} />
            <span className="choice-left">{left} szt.</span>
          </button>
        );
      })}
    </div>
  );
}

function Fields({ setupBot, bots, setupFirst, onBotChange, onFirstChange }) {
  const selected = bots.find((bot) => bot.name === setupBot);
  return (
    <div className="setup-fields">
      <div className="field-group">
        <label className="field-label" htmlFor="bot-select">
          Bot
        </label>
        <select
          id="bot-select"
          className="select"
          value={setupBot}
          onChange={(event) => onBotChange(event.target.value)}
        >
          {bots.map((bot) => (
            <option key={bot.name} value={bot.name}>
              {bot.name}
              {bot.language ? ` — ${bot.language}` : ""}
            </option>
          ))}
        </select>
        {selected && selected.source ? <p className="bot-source">{selected.source}</p> : null}
      </div>
      <div className="field-group">
        <span className="field-label">Pierwszy gracz</span>
        <div className="segmented">
          <label>
            <input
              type="radio"
              name="setup-first"
              value="0"
              checked={setupFirst === 0}
              onChange={() => onFirstChange(0)}
            />
            <span>Przeciwnik</span>
          </label>
          <label>
            <input
              type="radio"
              name="setup-first"
              value="1"
              checked={setupFirst === 1}
              onChange={() => onFirstChange(1)}
            />
            <span>Bot</span>
          </label>
        </div>
      </div>
    </div>
  );
}

export function SetupForm({
  setupHand,
  setupBot,
  bots,
  setupFirst,
  busy,
  formError,
  nextRound,
  round,
  firstPlayer,
  onAdd,
  onRemove,
  onBotChange,
  onFirstChange,
  onStart,
}) {
  const ready = setupHand.length === 6 && (nextRound || Boolean(setupBot));
  const eyebrow = nextRound ? "Nowa runda" : "Nowa gra";
  const title = nextRound ? `Ustaw rękę bota na rundę ${round}` : "Ustaw stół pod debugowanie";
  const lead =
    "Wybierz 6 kart bota. Wszystkie pozostałe karty trafiają do puli przeciwnika — " +
    "w swoich akcjach może zagrać dowolne z nich.";
  const buttonText = busy ? "Przetwarzam…" : nextRound ? "Zacznij rundę" : "Rozpocznij grę";
  const starter = firstPlayer === 1 ? "Bot" : "Przeciwnik";
  return (
    <section className={`setup-card${nextRound ? " in-modal" : ""}`}>
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="lead">{lead}</p>
      {nextRound ? (
        <div className="round-note">
          <span>Runda {round}</span>
          <span>Zaczyna: {starter}</span>
        </div>
      ) : (
        <Fields
          setupBot={setupBot}
          bots={bots}
          setupFirst={setupFirst}
          onBotChange={onBotChange}
          onFirstChange={onFirstChange}
        />
      )}
      <div className="hand-head">
        <h2>Ręka bota</h2>
        <span className="counter">{setupHand.length} / 6</span>
      </div>
      <HandSlots hand={setupHand} onRemove={onRemove} />
      <Picker hand={setupHand} onAdd={onAdd} />
      <p className="pool-note">
        Pozostałe karty: {15 - setupHand.length}. Po wybraniu sześciu pula przeciwnika będzie miała 15 kart.
      </p>
      {formError ? (
        <p className="form-error" role="alert">
          {formError}
        </p>
      ) : null}
      <button type="button" className="primary wide" disabled={!ready || busy} onClick={onStart}>
        {buttonText}
      </button>
    </section>
  );
}
