import { actionHtml, esc, logSummary, offerChoiceHtml, seatName } from "./ui.js";

function historyAction(entry) {
  if (entry.action === "secret") return { action: "secret", card: entry.cards[0] };
  if (entry.action === "competition") return { action: "competition", groups: entry.groups };
  return { action: entry.action, cards: entry.cards };
}

function offerOf(entry) {
  if (entry.action !== "gift" && entry.action !== "competition") return null;
  return {
    kind: entry.action === "gift" ? "gift" : "competition",
    cards: entry.cards,
    groups: entry.groups,
  };
}

function actorChip(seat) {
  return `<span class="actor-chip ${seat === 0 ? "human" : "bot"}">${seatName(seat)}</span>`;
}

function decisionRow(seat, body, decision = null) {
  const time = decision && decision.latency_ms !== null && decision.latency_ms !== undefined
    ? `<span class="decision-time">${esc(decision.latency_ms)} ms</span>`
    : "";
  return `<li class="decision-row ${seat === 0 ? "human" : "bot"}">` +
    `<div class="decision-main">${actorChip(seat)}<div class="decision-body">${body}</div>${time}</div></li>`;
}

function choiceBody(offer, choice) {
  return `<span class="choice-label">Wybiera:</span> ${offerChoiceHtml(offer, choice)}`;
}

export function renderLog(session) {
  const botActions = session.log.filter((entry) => entry.kind === "choose_action");
  const botResponses = session.log.filter((entry) => entry.kind === "respond_offer");
  const rows = [];
  for (const entry of session.history) {
    const offer = offerOf(entry);
    if (entry.seat === 1) {
      const decision = botActions.shift() || null;
      rows.push(decisionRow(1, decision ? logSummary(decision) : actionHtml(historyAction(entry)), decision));
      if (offer) {
        rows.push(decisionRow(0, Number.isInteger(entry.choice)
          ? choiceBody(offer, entry.choice)
          : `<span class="muted">czeka na wybór</span>`));
      }
      continue;
    }
    rows.push(decisionRow(0, actionHtml(historyAction(entry))));
    if (!offer) continue;
    const decision = botResponses.shift() || null;
    if (decision) rows.push(decisionRow(1, logSummary(decision), decision));
    else if (Number.isInteger(entry.choice)) {
      rows.push(decisionRow(1, logSummary({ kind: "respond_offer", offer, result: entry.choice })));
    } else rows.push(decisionRow(1, `<span class="muted">czeka na wybór</span>`));
  }
  for (const decision of [...botActions, ...botResponses]) {
    rows.push(decisionRow(1, logSummary(decision), decision));
  }
  if (!rows.length) return `<p class="empty-note">Brak ruchów w tej rundzie.</p>`;
  return `<ol class="decision-list">${rows.join("")}</ol>`;
}
