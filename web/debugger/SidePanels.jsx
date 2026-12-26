import { CARD_INFO, CardFace, cardName } from "../components/cards.jsx";

const OWNER_LABEL = { 0: "Przeciwnik", 1: "Bot" };
const GROUP_LABELS = {
  hand: "Ręka przeciwnika",
  secret: "Sekret przeciwnika",
  discards: "Odrzucone przeciwnika",
  deck: "Talia",
};

function boxPercent(view, card) {
  const item = view.candidates.find((candidate) => candidate.card === card);
  return item ? item.percent : 0;
}

export function BoxPanel({ session }) {
  const box = session.box;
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
        {CARD_INFO.map((info, card) => {
          const bot = boxPercent(box.bot, card);
          const opponent = boxPercent(box.opponent, card);
          const zero = bot === 0 && opponent === 0;
          const botEntry = box.bot.candidates.find((candidate) => candidate.card === card);
          const oppEntry = box.opponent.candidates.find((candidate) => candidate.card === card);
          const botTitle = `Bot: ${bot}% (${botEntry?.count ?? 0} z ${box.bot.total} nieznanych)`;
          const oppTitle = `Przeciwnik: ${opponent}% (${oppEntry?.count ?? 0} z ${box.opponent.total} nieznanych)`;
          return (
            <li key={card} className={`box-prob-row${zero ? " zero" : ""}`}>
              <span className="box-prob-card">
                <CardFace card={card} mini />
                <span className="box-prob-name">
                  <strong>{info.item}</strong>
                  <small>{info.value} pkt</small>
                </span>
              </span>
              <span className={`box-prob-pct${bot === 100 ? " certain" : ""}`} title={botTitle}>
                {bot}%
              </span>
              <span className={`box-prob-pct${opponent === 100 ? " certain" : ""}`} title={oppTitle}>
                {opponent}%
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function HiddenChip({ card, group }) {
  const expected = group.expected[card];
  const probability = group.probabilities[card];
  if (!expected) return null;
  const value = group.capacity === 1 ? `${Math.round(probability * 100)}%` : expected.toFixed(1);
  const title =
    `${cardName(card)}: ${(probability * 100).toFixed(1)}% szansy na choć jedną kartę ` +
    `w tej grupie, oczekiwane ${expected.toFixed(2)} szt.`;
  return (
    <span className={`hidden-chip card-${card}`} title={title}>
      <CardFace card={card} mini />
      <b>{value}</b>
    </span>
  );
}

function HiddenGroup({ group }) {
  const label = GROUP_LABELS[group.key] || group.key;
  const count = `${group.capacity} ${group.capacity === 1 ? "karta" : "karty"}`;
  return (
    <div className={`hidden-group${group.capacity === 0 ? " empty" : ""}`}>
      <div className="hidden-group-head">
        <strong>{label}</strong>
        <span>{count}</span>
      </div>
      <div className="hidden-chips">
        {group.capacity === 0 ? (
          <span className="empty">—</span>
        ) : (
          CARD_INFO.map((_, card) => <HiddenChip key={card} card={card} group={group} />)
        )}
      </div>
    </div>
  );
}

export function HiddenPanel({ session }) {
  const hidden = session.hidden;
  if (!hidden) return null;
  return (
    <section className="side-section hidden-section">
      <div className="section-title">
        <h2>Ukryte karty bota</h2>
        <span className="table-hint">{hidden.total} nieznanych</span>
      </div>
      <p className="hidden-note">
        Rozkład równomierny względem wiedzy bota. Dla grup 1-kartowych procent, dla pozostałych oczekiwana liczba kart.
      </p>
      <div className="hidden-groups">
        {hidden.groups
          .filter((group) => group.key !== "box")
          .map((group) => (
            <HiddenGroup key={group.key} group={group} />
          ))}
      </div>
    </section>
  );
}

function InlineCards({ cards }) {
  return (
    <span className="card-stack">
      {cards.map((card, index) => (
        <CardFace key={index} card={card} />
      ))}
    </span>
  );
}

function ActionNode({ action }) {
  if (!action || typeof action !== "object") return <span className="bad">nieprawidłowa akcja</span>;
  const name = action.action;
  const cards = action.cards || [];
  if (name === "secret")
    return (
      <>
        <strong>Sekret</strong> <CardFace card={action.card} />
      </>
    );
  if (name === "trade_off")
    return (
      <>
        <strong>Eliminacja</strong> <InlineCards cards={cards} />
      </>
    );
  if (name === "gift")
    return (
      <>
        <strong>Kompromis</strong> <InlineCards cards={cards} />
      </>
    );
  if (name === "competition") {
    return (
      <>
        <strong>Podwójny Podarunek</strong>{" "}
        {(action.groups || []).map((group, index) => (
          <span key={index}>
            {index > 0 ? " / " : null}
            <span className="group-inline">
              {group.map((card, i) => (
                <CardFace key={i} card={card} />
              ))}
            </span>
          </span>
        ))}
      </>
    );
  }
  return <span className="bad">{String(name)}</span>;
}

function OfferChoiceNode({ offer, choice }) {
  if (!offer || !Number.isInteger(choice)) return <span className="bad">nieprawidłowy wybór</span>;
  if (offer.kind === "gift") {
    const card = offer.cards && offer.cards[choice];
    return card === undefined ? <span className="bad">wybór poza zakresem</span> : <CardFace card={card} />;
  }
  const group = offer.groups && offer.groups[choice];
  return group ? <InlineCards cards={group} /> : <span className="bad">wybór poza zakresem</span>;
}

function LogSummaryNode({ entry }) {
  if (entry.error) return <span className="bad">{entry.error}</span>;
  if (entry.kind === "choose_action") return <ActionNode action={entry.result} />;
  if (entry.kind === "respond_offer") {
    const label = entry.offer && entry.offer.kind === "gift" ? "Przyjął" : "Wybrał grupę";
    return (
      <>
        <strong>{label}</strong> <OfferChoiceNode offer={entry.offer} choice={entry.result} />
      </>
    );
  }
  return null;
}

function historyAction(entry) {
  if (entry.action === "secret") return { action: "secret", card: entry.cards[0] };
  if (entry.action === "competition") return { action: "competition", groups: entry.groups };
  return { action: entry.action, cards: entry.cards };
}

function offerOf(entry) {
  if (entry.action !== "gift" && entry.action !== "competition") return null;
  return { kind: entry.action === "gift" ? "gift" : "competition", cards: entry.cards, groups: entry.groups };
}

function DecisionRow({ seat, children, decision = null }) {
  const time =
    decision && decision.latency_ms !== null && decision.latency_ms !== undefined ? (
      <span className="decision-time">{decision.latency_ms} ms</span>
    ) : null;
  return (
    <li className={`decision-row ${seat === 0 ? "human" : "bot"}`}>
      <div className="decision-main">
        <span className={`actor-chip ${seat === 0 ? "human" : "bot"}`}>{OWNER_LABEL[seat]}</span>
        <div className="decision-body">{children}</div>
        {time}
      </div>
    </li>
  );
}

export function RoundLog({ session }) {
  const botActions = session.log.filter((entry) => entry.kind === "choose_action");
  const botResponses = session.log.filter((entry) => entry.kind === "respond_offer");
  const rows = [];
  for (const entry of session.history) {
    const offer = offerOf(entry);
    if (entry.seat === 1) {
      const decision = botActions.shift() || null;
      rows.push(
        <DecisionRow key={`h-${rows.length}`} seat={1} decision={decision}>
          {decision ? <LogSummaryNode entry={decision} /> : <ActionNode action={historyAction(entry)} />}
        </DecisionRow>,
      );
      if (offer) {
        rows.push(
          <DecisionRow key={`h-${rows.length}`} seat={0}>
            {Number.isInteger(entry.choice) ? (
              <>
                <span className="choice-label">Wybiera:</span> <OfferChoiceNode offer={offer} choice={entry.choice} />
              </>
            ) : (
              <span className="muted">czeka na wybór</span>
            )}
          </DecisionRow>,
        );
      }
      continue;
    }
    rows.push(
      <DecisionRow key={`h-${rows.length}`} seat={0}>
        <ActionNode action={historyAction(entry)} />
      </DecisionRow>,
    );
    if (!offer) continue;
    const decision = botResponses.shift() || null;
    if (decision)
      rows.push(
        <DecisionRow key={`h-${rows.length}`} seat={1} decision={decision}>
          <LogSummaryNode entry={decision} />
        </DecisionRow>,
      );
    else if (Number.isInteger(entry.choice)) {
      rows.push(
        <DecisionRow key={`h-${rows.length}`} seat={1}>
          <LogSummaryNode entry={{ kind: "respond_offer", offer, result: entry.choice }} />
        </DecisionRow>,
      );
    } else
      rows.push(
        <DecisionRow key={`h-${rows.length}`} seat={1}>
          <span className="muted">czeka na wybór</span>
        </DecisionRow>,
      );
  }
  for (const decision of [...botActions, ...botResponses]) {
    rows.push(
      <DecisionRow key={`d-${rows.length}`} seat={1} decision={decision}>
        <LogSummaryNode entry={decision} />
      </DecisionRow>,
    );
  }
  if (!rows.length) return <p className="empty-note">Brak ruchów w tej rundzie.</p>;
  return <ol className="decision-list">{rows}</ol>;
}
