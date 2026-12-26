import { CARD_INFO, CardFace } from "../components/cards.jsx";

function boxEntry(view, card) {
  return view.candidates.find((candidate) => candidate.card === card);
}

function boxPercent(view, card) {
  const item = boxEntry(view, card);
  return item ? item.percent : 0;
}

function PercentCell({ value, title }) {
  return (
    <span className={`box-prob-pct${value === 100 ? " certain" : ""}`} title={title}>
      {value}%
    </span>
  );
}

function BoxRow({ box, card, info }) {
  const bot = boxPercent(box.bot, card);
  const opponent = boxPercent(box.opponent, card);
  const zero = bot === 0 && opponent === 0;
  const botEntry = boxEntry(box.bot, card);
  const oppEntry = boxEntry(box.opponent, card);
  const botTitle = `Bot: ${bot}% (${botEntry?.count ?? 0} z ${box.bot.total} nieznanych)`;
  const oppTitle = `Przeciwnik: ${opponent}% (${oppEntry?.count ?? 0} z ${box.opponent.total} nieznanych)`;
  return (
    <li className={`box-prob-row${zero ? " zero" : ""}`}>
      <span className="box-prob-card">
        <CardFace card={card} mini />
        <span className="box-prob-name">
          <strong>{info.item}</strong>
          <small>{info.value} pkt</small>
        </span>
      </span>
      <PercentCell value={bot} title={botTitle} />
      <PercentCell value={opponent} title={oppTitle} />
    </li>
  );
}

export function BoxPanel({ session }) {
  const { box } = session;
  return (
    <section className="side-section" aria-label="Spalona" hidden>
      <div className="section-title">
        <h2>Spalona</h2>
        <span className="table-hint">szansa z nieznanych kart</span>
      </div>
      <div className="box-prob-head">
        <span>Karta</span>
        <span>Bot</span>
        <span>Przeciwnik</span>
      </div>
      <ol className="box-prob-list">
        {CARD_INFO.map((info, card) => (
          <BoxRow key={card} box={box} card={card} info={info} />
        ))}
      </ol>
    </section>
  );
}
