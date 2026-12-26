import { ActionNode, LogSummaryNode, OfferChoiceNode, historyAction, offerOf } from "./RoundLogNodes.jsx";

const OWNER_LABEL = { 0: "Przeciwnik", 1: "Bot" };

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
  if (offer) {
    rows.push(offerChoiceRow(`h-${index}-b`, entry, offer));
  }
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
  if (offer) {
    rows.push(botOfferRows(entry, offer, `h-${index}-b`, decisions));
  }
  return rows;
}

function historyEntryRows(entry, index, decisions) {
  if (entry.seat === 1) {
    return botSeatRows(entry, index, decisions);
  }
  return humanSeatRows(entry, index, decisions);
}

function pendingRows(rows, decisions) {
  for (const decision of [...decisions.botActions, ...decisions.botResponses]) {
    rows.push(
      <DecisionRow key={`d-${rows.length}`} seat={1} decision={decision}>
        <LogSummaryNode entry={decision} />
      </DecisionRow>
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
  if (!rows.length) {
    return <p className="empty-note">Brak ruchów w tej rundzie.</p>;
  }
  return <ol className="decision-list">{rows}</ol>;
}
