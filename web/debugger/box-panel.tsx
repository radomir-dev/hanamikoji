import { CARD_INFO, CardFace } from "../components/cards.tsx";
import type { BoxCandidate, BoxState, BoxView, Card, CardInfo, SessionSnapshot } from "./types.ts";

const boxEntry = (view: BoxView, card: Card): BoxCandidate | undefined =>
  view.candidates.find((candidate) => candidate.card === card);

const boxPercent = (view: BoxView, card: Card) => {
  const item = boxEntry(view, card);
  return item ? item.percent : 0;
};

const PercentCell = ({ value, title }: { value: number; title: string }) => (
  <span className={`box-prob-pct${value === 100 ? " certain" : ""}`} title={title}>
    {value}%
  </span>
);

const BoxRow = ({ box, card, info }: { box: BoxState; card: Card; info: CardInfo }) => {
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
};

export const BoxPanel = ({ session }: { session: SessionSnapshot }) => {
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
};
