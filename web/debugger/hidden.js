import { CARD_INFO, cardFace, cardName, esc } from "./ui.js";

const GROUP_LABELS = {
  hand: "Ręka przeciwnika",
  secret: "Sekret przeciwnika",
  discards: "Odrzucone przeciwnika",
  deck: "Talia",
};

function chip(card, group) {
  const expected = group.expected[card];
  const probability = group.probabilities[card];
  if (!expected) return "";
  const value = group.capacity === 1
    ? `${Math.round(probability * 100)}%`
    : expected.toFixed(1);
  const title = `${cardName(card)}: ${(probability * 100).toFixed(1)}% szansy na choć jedną kartę ` +
    `w tej grupie, oczekiwane ${expected.toFixed(2)} szt.`;
  return `<span class="hidden-chip card-${card}" title="${esc(title)}">` +
    `${cardFace(card, { mini: true })}<b>${value}</b></span>`;
}

function groupRow(group) {
  const label = GROUP_LABELS[group.key] || group.key;
  const count = `${group.capacity} ${group.capacity === 1 ? "karta" : "karty"}`;
  const chips = CARD_INFO.map((_, card) => chip(card, group)).join("");
  return `<div class="hidden-group${group.capacity === 0 ? " empty" : ""}">` +
    `<div class="hidden-group-head"><strong>${esc(label)}</strong><span>${count}</span></div>` +
    `<div class="hidden-chips">${group.capacity === 0 ? `<span class="empty">—</span>` : chips}</div></div>`;
}

export function renderHidden(session) {
  const hidden = session.hidden;
  if (!hidden) return "";
  return `<section class="side-section hidden-section">` +
    `<div class="section-title"><h2>Ukryte karty bota</h2>` +
    `<span class="table-hint">${hidden.total} nieznanych</span></div>` +
    `<p class="hidden-note">Rozkład równomierny względem wiedzy bota. Dla grup 1-kartowych procent, ` +
    `dla pozostałych oczekiwana liczba kart.</p>` +
    `<div class="hidden-groups">${hidden.groups.filter((group) => group.key !== "box").map(groupRow).join("")}</div></section>`;
}
