export const CARD_COUNTS = [2, 2, 2, 3, 3, 4, 5];
export const CARD_INFO = [
  { value: 2, color: "fioletowa", item: "Flet" },
  { value: 2, color: "czerwona", item: "Wachlarz" },
  { value: 2, color: "żółta", item: "Zwój" },
  { value: 3, color: "pomarańczowa", item: "Shamisen" },
  { value: 3, color: "niebieska", item: "Parasol" },
  { value: 4, color: "zielona", item: "Herbata" },
  { value: 5, color: "różowa", item: "Kwiaty" },
];
export const ACTIONS = {
  secret: { label: "Sekret", needs: 1 },
  trade_off: { label: "Eliminacja", needs: 2 },
  gift: { label: "Kompromis", needs: 3 },
  competition: { label: "Podwójny Podarunek", needs: 4 },
};
export const ACTION_ORDER = ["secret", "trade_off", "gift", "competition"];
export const PHASE_LABELS = {
  setup: "Nowa runda",
  bot_draw: "Tura bota",
  human_action: "Tura przeciwnika",
  human_choice: "Odpowiedz na ofertę",
  reveal_secret: "Ujawnij Sekret",
  game_over: "Koniec gry",
  error: "Błąd bota",
};

export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[ch]);
}

export function cardName(card) {
  const info = CARD_INFO[card];
  return `${info.color} gejsza · ${info.item} · ${info.value} pkt`;
}

export function cardFace(card, { tiny = false, muted = false } = {}) {
  if (card === null || card === undefined) {
    const unknown = ["card-face", "card-unknown"];
    if (tiny) unknown.push("tiny");
    return `<span class="${unknown.join(" ")}" title="Karta nieznana"><span class="card-num">?</span><span class="card-pts">ukryta</span></span>`;
  }
  const info = CARD_INFO[card];
  const classes = ["card-face", `card-${card}`];
  if (tiny) classes.push("tiny");
  if (muted) classes.push("muted");
  return `<span class="${classes.join(" ")}" title="${esc(cardName(card))}">` +
    `<span class="card-num">${info.value}</span><span class="card-pts">pkt</span></span>`;
}

export function cardStack(cards, { tiny = true } = {}) {
  if (!cards || cards.length === 0) return `<span class="empty">—</span>`;
  const sorted = [...cards].sort((a, b) => (a ?? -1) - (b ?? -1));
  return `<span class="card-stack">${sorted.map((card) => cardFace(card, { tiny })).join("")}</span>`;
}

export function seatName(seat) {
  return seat === 0 ? "Przeciwnik" : "Bot";
}

export function actionHtml(action) {
  if (!action || typeof action !== "object") return `<span class="bad">nieprawidłowa akcja</span>`;
  const name = action.action;
  const cards = action.cards || [];
  if (name === "secret") return `<strong>Sekret</strong> ${cardFace(action.card, { tiny: true })}`;
  if (name === "trade_off") {
    return `<strong>Eliminacja</strong> ${cards.map((c) => cardFace(c, { tiny: true })).join("")}`;
  }
  if (name === "gift") {
    return `<strong>Kompromis</strong> ${cards.map((c) => cardFace(c, { tiny: true })).join("")}`;
  }
  if (name === "competition") {
    const groups = action.groups || [];
    return `<strong>Podwójny Podarunek</strong> ${groups.map((group) =>
      `<span class="group-inline">${group.map((c) => cardFace(c, { tiny: true })).join("")}</span>`).join(" / ")}`;
  }
  return `<span class="bad">${esc(name)}</span>`;
}

export function offerChoiceHtml(offer, choice) {
  if (!offer || !Number.isInteger(choice)) return `<span class="bad">nieprawidłowy wybór</span>`;
  if (offer.kind === "gift") {
    const card = offer.cards && offer.cards[choice];
    return card === undefined ? `<span class="bad">wybór poza zakresem</span>` : cardFace(card, { tiny: true });
  }
  const group = offer.groups && offer.groups[choice];
  if (!group) return `<span class="bad">wybór poza zakresem</span>`;
  return group.map((c) => cardFace(c, { tiny: true })).join("");
}

export function logSummary(entry) {
  if (entry.error) return `<span class="bad">${esc(entry.error)}</span>`;
  if (entry.kind === "choose_action") return actionHtml(entry.result);
  if (entry.kind === "respond_offer") {
    const label = entry.offer && entry.offer.kind === "gift" ? "Przyjął" : "Wybrał grupę";
    return `<strong>${label}</strong> ${offerChoiceHtml(entry.offer, entry.result)}`;
  }
  return "";
}
