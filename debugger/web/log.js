import { actionHtml, esc, logSummary, offerChoiceHtml, seatName } from "./ui.js";

function historyAction(entry) {
  if (entry.action === "secret") return { action: "secret", card: entry.cards[0] };
  if (entry.action === "competition") return { action: "competition", groups: entry.groups };
  return { action: entry.action, cards: entry.cards };
}

function historyChoice(entry) {
  if (entry.action !== "gift" && entry.action !== "competition") return "";
  if (!Number.isInteger(entry.choice)) return `<span class="muted"> · czeka na wybór</span>`;
  const offer = {
    kind: entry.action === "gift" ? "gift" : "competition",
    cards: entry.cards,
    groups: entry.groups,
  };
  return `<span class="choice-note"> → wybrano ${offerChoiceHtml(offer, entry.choice)}</span>`;
}

export function renderHistory(session) {
  if (!session.history.length) {
    return `<p class="empty-note">Brak ruchów w tej rundzie.</p>`;
  }
  const items = session.history.map((entry) => {
    const side = entry.seat === 0 ? "human" : "bot";
    return `<li class="history-item ${side}"><span class="actor">${seatName(entry.seat)}</span>` +
      `<div class="history-body">${actionHtml(historyAction(entry))}${historyChoice(entry)}</div></li>`;
  }).join("");
  return `<ol class="history-list">${items}</ol>`;
}

function detailBlock(title, data, open = true) {
  if (data === null || data === undefined) return "";
  const text = typeof data === "string" ? data : JSON.stringify(data, null, 2);
  return `<details class="json-block" ${open ? "open" : ""}><summary>${title}</summary>` +
    `<pre>${esc(text)}</pre></details>`;
}

function logEntry(entry, expanded) {
  const isOpen = expanded === entry.id;
  const kind = entry.kind === "choose_action" ? "Wybór akcji" : "Odpowiedź na ofertę";
  const time = entry.latency_ms === null ? "—" : `${entry.latency_ms} ms`;
  const body = isOpen
    ? `<div class="log-body">` +
      `<div class="log-meta">${esc(kind)} · ${esc(time)} · id ${entry.id}</div>` +
      detailBlock("Stan wysłany botowi", entry.state) +
      detailBlock("Oferta", entry.offer) +
      detailBlock("Odpowiedź bota", entry.reply) +
      (entry.error ? detailBlock("Błąd", entry.error) : "") +
      `</div>`
    : "";
  return `<article class="log-entry${isOpen ? " open" : ""}${entry.error ? " failed" : ""}">` +
    `<button type="button" class="log-head" data-toggle-log="${entry.id}" aria-expanded="${isOpen}">` +
    `<span class="log-top"><span class="log-id">#${entry.id}</span><span class="log-time">${esc(time)}</span>` +
    `<span class="log-chevron">${isOpen ? "▴" : "▾"}</span></span>` +
    `<span class="log-summary">${logSummary(entry)}</span></button>${body}</article>`;
}

export function renderLog(session, expanded) {
  if (!session.log.length) return `<p class="empty-note">Bot jeszcze nie podejmował decyzji.</p>`;
  const entries = [...session.log].reverse().map((entry) => logEntry(entry, expanded)).join("");
  return `<div class="log-list">${entries}</div>`;
}
