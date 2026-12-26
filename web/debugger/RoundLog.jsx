import { CardFace } from "../components/cards.jsx";

const OWNER_LABEL = { 0: "Przeciwnik", 1: "Bot" };

function InlineCards({ cards }) {
  return (
    <span className="card-stack">
      {cards.map((card, index) => (
        <CardFace key={index} card={card} />
      ))}
    </span>
  );
}

function SecretNode({ card }) {
  return (
    <>
      <strong>Sekret</strong> <CardFace card={card} />
    </>
  );
}

function ClusterNode({ label, cards }) {
  return (
    <>
      <strong>{label}</strong> <InlineCards cards={cards} />
    </>
  );
}

function CompetitionNode({ groups }) {
  return (
    <>
      <strong>Podwójny Podarunek</strong>{" "}
      {groups.map((group, index) => (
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

function ActionNode({ action }) {
  if (!action || typeof action !== "object") return <span className="bad">nieprawidłowa akcja</span>;
  const name = action.action;
  const cards = action.cards || [];
  if (name === "secret") return <SecretNode card={action.card} />;
  if (name === "trade_off") return <ClusterNode label="Eliminacja" cards={cards} />;
  if (name === "gift") return <ClusterNode label="Kompromis" cards={cards} />;
  if (name === "competition") return <CompetitionNode groups={action.groups || []} />;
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

function botMoveRow(key, entry, decision) {
  return (
    <DecisionRow key={key} seat={1} decision={decision}>
      {decision ? <LogSummaryNode entry={decision} /> : <ActionNode action={historyAction(entry)} />}
    </DecisionRow>
  );
}

function offerChoiceRow(key, entry, offer) {
  return (
    <DecisionRow key={key} seat={0}>
      {Number.isInteger(entry.choice) ? (
        <>
          <span className="choice-label">Wybiera:</span> <OfferChoiceNode offer={offer} choice={entry.choice} />
        </>
      ) : (
        <span className="muted">czeka na wybór</span>
      )}
    </DecisionRow>
  );
}

function botSeatRows(entry, index, decisions) {
  const decision = decisions.botActions.shift() || null;
  const rows = [botMoveRow(`h-${index}-a`, entry, decision)];
  const offer = offerOf(entry);
  if (offer) rows.push(offerChoiceRow(`h-${index}-b`, entry, offer));
  return rows;
}

function botOfferRows(entry, offer, key, decisions) {
  const decision = decisions.botResponses.shift() || null;
  if (decision) {
    return (
      <DecisionRow key={key} seat={1} decision={decision}>
        <LogSummaryNode entry={decision} />
      </DecisionRow>
    );
  }
  if (Number.isInteger(entry.choice)) {
    return (
      <DecisionRow key={key} seat={1}>
        <LogSummaryNode entry={{ kind: "respond_offer", offer, result: entry.choice }} />
      </DecisionRow>
    );
  }
  return (
    <DecisionRow key={key} seat={1}>
      <span className="muted">czeka na wybór</span>
    </DecisionRow>
  );
}

function humanSeatRows(entry, index, decisions) {
  const rows = [
    <DecisionRow key={`h-${index}-a`} seat={0}>
      <ActionNode action={historyAction(entry)} />
    </DecisionRow>,
  ];
  const offer = offerOf(entry);
  if (offer) rows.push(botOfferRows(entry, offer, `h-${index}-b`, decisions));
  return rows;
}

function historyEntryRows(entry, index, decisions) {
  if (entry.seat === 1) return botSeatRows(entry, index, decisions);
  return humanSeatRows(entry, index, decisions);
}

function pendingRows(rows, decisions) {
  for (const decision of [...decisions.botActions, ...decisions.botResponses]) {
    rows.push(
      <DecisionRow key={`d-${rows.length}`} seat={1} decision={decision}>
        <LogSummaryNode entry={decision} />
      </DecisionRow>,
    );
  }
  return rows;
}

export function RoundLog({ session }) {
  const decisions = {
    botActions: session.log.filter((entry) => entry.kind === "choose_action"),
    botResponses: session.log.filter((entry) => entry.kind === "respond_offer"),
  };
  const historyRows = session.history.flatMap((entry, index) => historyEntryRows(entry, index, decisions));
  const rows = pendingRows(historyRows, decisions);
  if (!rows.length) return <p className="empty-note">Brak ruchów w tej rundzie.</p>;
  return <ol className="decision-list">{rows}</ol>;
}
