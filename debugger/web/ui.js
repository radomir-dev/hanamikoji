export const CARD_COUNTS = [2, 2, 2, 3, 3, 4, 5];
export const CARD_INFO = [
  { value: 2, color: "fioletowa", item: "Flet", flag: "日式篠笛" },
  { value: 2, color: "czerwona", item: "Wachlarz", flag: "舞扇" },
  { value: 2, color: "żółta", item: "Zwój", flag: "古書卷軸" },
  { value: 3, color: "pomarańczowa", item: "Shamisen", flag: "三味線" },
  { value: 3, color: "niebieska", item: "Parasol", flag: "油紙傘" },
  { value: 4, color: "zielona", item: "Herbata", flag: "茶具" },
  { value: 5, color: "różowa", item: "Kwiaty", flag: "櫻花髮簪" },
];
const ITEM_PATHS = [
  `<path d="M9 18V5l10-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/>`,
  `<path d="M12 20 4 8a11 11 0 0 1 16 0z"/><path d="M12 20V7M8.5 19 7 10M15.5 19 17 10"/>`,
  `<path d="M6 7a2 2 0 0 1 2-2h10v14H8a2 2 0 0 1-2-2z"/><path d="M6 17a2 2 0 0 1 2-2h10"/>`,
  `<path d="M12 3c4 0 7 4 7 9 0 4-2.5 9-7 9s-7-5-7-9c0-5 3-9 7-9z"/><path d="M9 10h6M9 14h6"/>`,
  `<path d="M12 3a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9z"/><path d="M12 12v6a2 2 0 0 0 4 0"/>`,
  `<path d="M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h2a2 2 0 0 1 0 4h-2"/><path d="M8 3c0 1 1 1 1 2s-1 1-1 2M12 3c0 1 1 1 1 2s-1 1-1 2"/>`,
  `<circle cx="12" cy="12" r="2.2"/><path d="M12 9.8c0-3.3 4-3.3 4 0 0 1.4-1.8 2.2-4 2.2M14.2 12c3.3 0 3.3 4 0 4-1.4 0-2.2-1.8-2.2-4M12 14.2c0 3.3-4 3.3-4 0 0-1.4 1.8-2.2 4-2.2M9.8 12c-3.3 0-3.3-4 0-4 1.4 0 2.2 1.8 2.2 4"/>`,
];
export function itemIcon(card) {
  return `<svg class="item-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ITEM_PATHS[card] || ""}</svg>`;
}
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

export function cardFace(card, { tiny = false, muted = false, mini = false } = {}) {
  if (card === null || card === undefined) {
    const unknown = ["card-face", "card-unknown"];
    if (tiny) unknown.push("tiny");
    if (mini) unknown.push("mini");
    const content = mini ? `<span class="card-mini-num">?</span>` : `<span class="card-num">?</span><span class="card-pts">ukryta</span>`;
    return `<span class="${unknown.join(" ")}" role="img" aria-label="Karta nieznana" title="Karta nieznana">${content}</span>`;
  }
  const info = CARD_INFO[card];
  const classes = ["card-face", `card-${card}`];
  if (tiny) classes.push("tiny");
  if (muted) classes.push("muted");
  if (mini) classes.push("mini");
  const title = esc(cardName(card));
  if (mini) {
    return `<span class="${classes.join(" ")}" role="img" aria-label="${title}" title="${title}">` +
      `<span class="card-mini-num">${info.value}</span></span>`;
  }
  return `<span class="${classes.join(" ")}" role="img" aria-label="${title}" title="${title}">` +
    `<span class="flag"><b>${info.value}</b><i lang="zh-Hant">${esc(info.flag)}</i></span>` +
    `<span class="flag end" aria-hidden="true"><b>${info.value}</b></span></span>`;
}

export function cardStack(cards, { tiny = true, mini = false } = {}) {
  if (!cards || cards.length === 0) return `<span class="empty">—</span>`;
  const sorted = [...cards].sort((a, b) => (a ?? -1) - (b ?? -1));
  return `<span class="card-stack">${sorted.map((card) => cardFace(card, { tiny: mini ? false : tiny, mini })).join("")}</span>`;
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

export function themeToggle() {
  return `<button type="button" class="ghost theme-toggle" data-theme-toggle title="Przełącz motyw" aria-label="Przełącz motyw">` +
    `<span class="to-dark">Ciemny</span><span class="to-light">Jasny</span></button>`;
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
