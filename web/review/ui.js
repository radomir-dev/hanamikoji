export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[ch]);
}

const FLAG_NAMES = ["日式篠笛", "舞扇", "古書卷軸", "三味線", "油紙傘", "茶具", "櫻花髮簪"];

export const KIND_LABELS = {
  round_start: "start rundy",
  draw: "dobranie",
  action: "akcja",
  response: "odpowiedź",
  score: "rozliczenie",
};

export function cardName(card, cards) {
  const info = cards[card];
  return `${info.color} · ${info.item} · ${info.value} pkt`;
}

export function cardFace(card, cards, { tiny = false, mini = false } = {}) {
  if (typeof card !== "number" || cards[card] === undefined) {
    const classes = ["card-face", "card-unknown"];
    if (tiny) classes.push("tiny");
    if (mini) classes.push("mini");
    const content = mini ? `<span class="card-mini-num">?</span>` : `<span class="card-num">?</span><span class="card-pts">ukryta</span>`;
    return `<span class="${classes.join(" ")}" role="img" aria-label="Karta nieznana" title="Karta nieznana">${content}</span>`;
  }
  const info = cards[card];
  const title = `${info.color} gejsza · ${info.item} · ${info.value} pkt`;
  const classes = ["card-face", `card-${card}`];
  if (tiny) classes.push("tiny");
  if (mini) classes.push("mini");
  if (mini) {
    return `<span class="${classes.join(" ")}" role="img" aria-label="${esc(title)}" title="${esc(title)}">` +
      `<span class="card-mini-num">${info.value}</span></span>`;
  }
  return `<span class="${classes.join(" ")}" role="img" aria-label="${esc(title)}" title="${esc(title)}">` +
    `<span class="flag"><b>${info.value}</b><i lang="zh-Hant">${esc(FLAG_NAMES[card] || "")}</i></span>` +
    `<span class="flag end" aria-hidden="true"><b>${info.value}</b></span></span>`;
}

export function cardList(list, cards, opts = {}) {
  if (!list || list.length === 0) return `<span class="empty">—</span>`;
  const sorted = [...list].sort((a, b) => a - b);
  return `<span class="card-stack">${sorted.map((card) => cardFace(card, cards, opts)).join("")}</span>`;
}

function secretValue(value, cards) {
  if (value === "?") return `<span class="unknown-pill">nieznany</span>`;
  if (value === null || value === undefined) return `<span class="empty">—</span>`;
  return cardFace(value, cards, { mini: true });
}

function usedTiles(used, actions, player) {
  return actions.map((action, index) => {
    const done = used.includes(action.key);
    const tileAction = action.key === "trade_off" ? "discard" : action.key;
    return `<span class="tile" data-action="${tileAction}" data-player="${player}" data-used="${done}" ` +
      `role="img" aria-label="${esc(action.label)}" title="${esc(action.label)}"><b>${index + 1}</b></span>`;
  }).join("");
}

function publicStack(count, card, cards) {
  if (!count) return `<span class="empty">—</span>`;
  const faces = Array.from({ length: count }, () => cardFace(card, cards, { tiny: true })).join("");
  return `<span class="public-pile" data-count="${count}">${faces}<span class="pile-count">${count}</span></span>`;
}

export function describeStep(step, selection, data, names) {
  const actor = names[step.actor] || "—";
  const knows = selection === "truth" || selection === step.actor;
  if (step.kind === "round_start") {
    return {
      title: `Start rundy ${step.round}`,
      detail: `${actor} zaczyna rundę i dobiera kartę. W logu jego ręka ma od razu 7 kart (nie wiadomo, która była dobraniem).`,
    };
  }
  if (step.kind === "draw") {
    const card = knows ? ` Dobiera ${cardName(step.card, data.cards)}.` : " Karta jest znana tylko dobierającemu.";
    return { title: `Dobranie: ${actor}`, detail: `${actor} dobiera kartę.${card}` };
  }
  if (step.kind === "action") {
    const action = step.action;
    let text;
    if (action.action === "gift") {
      text = `Kompromis: ${action.cards.map((card) => cardName(card, data.cards)).join(", ")}.`;
    } else if (action.action === "competition") {
      const groups = action.groups.map((group) =>
        `[${group.map((card) => cardName(card, data.cards)).join(", ")}]`).join(" albo ");
      text = `Podwójny Podarunek: ${groups}.`;
    } else if (action.action === "secret") {
      text = knows ? `Sekret: ${cardName(action.card, data.cards)}.` : "Sekret: karta ukryta przed przeciwnikiem.";
    } else {
      text = knows
        ? `Eliminacja: ${action.cards.map((card) => cardName(card, data.cards)).join(", ")}.`
        : "Eliminacja: 2 karty ukryte przed przeciwnikiem.";
    }
    return { title: `Akcja: ${actor}`, detail: `${actor} wykonuje akcję. ${text}` };
  }
  if (step.kind === "response") {
    const cards = step.chosen_cards.map((card) => cardName(card, data.cards)).join(", ");
    return { title: `Odpowiedź: ${actor}`, detail: `${actor} odpowiada na ofertę i wybiera: ${cards}.` };
  }
  const secrets = step.revealed_secrets || [];
  const secretText = secrets.map((card, seat) =>
    `${names[data.players[seat].id]}: ${cardName(card, data.cards)}`).join("; ");
  return {
    title: "Ujawnienie sekretów i rozliczenie rundy",
    detail: `Sekrety: ${secretText}. Wynik: ${names[data.players[0].id]} ${step.after.truth.score[0]} pkt, ` +
      `${names[data.players[1].id]} ${step.after.truth.score[1]} pkt.`,
  };
}

function geishaFlag(info, g, end = false) {
  return `<span class="flag${end ? " end" : ""}"${end ? ' aria-hidden="true"' : ""}>` +
    `<b>${info.value}</b><i lang="zh-Hant">${esc(FLAG_NAMES[g] || "")}</i></span>`;
}

export function renderBoard(projected, data, heroSeat, opponentSeat, names) {
  const cols = data.cards.map((info, g) => {
    const owner = projected.marks[g];
    const ownerName = owner === 0 || owner === 1 ? names[data.players[owner].id] : "wolna gejsza";
    const favor = owner === heroSeat ? "me" : owner === opponentSeat ? "opp" : "none";
    const favorLabel = `Żeton przychylności: ${ownerName}`;
    return `<article class="geisha card-${g}">` +
      `<div class="public-stack top" title="Karty gracza ${esc(names[data.players[opponentSeat].id])}">` +
      publicStack(projected.public[opponentSeat][g], g, data.cards) + `</div>` +
      `<div class="geisha-card" data-favor="${favor}" aria-label="${esc(cardName(g, data.cards))}, ${esc(ownerName)}">` +
      geishaFlag(info, g) + geishaFlag(info, g, true) +
      `<span class="favor-token" role="img" aria-label="${esc(favorLabel)}" title="${esc(favorLabel)}"></span>` +
      `</div>` +
      `<div class="public-stack bottom" title="Karty gracza ${esc(names[data.players[heroSeat].id])}">` +
      publicStack(projected.public[heroSeat][g], g, data.cards) + `</div>` +
      `</article>`;
  }).join("");
  const removed = projected.truth
    ? `<aside class="side-pile"><span class="pile-label">Pudełko</span>${cardFace(projected.removed, data.cards, { tiny: true })}</aside>`
    : `<aside class="side-pile"><span class="pile-label">Pudełko</span><span class="unknown-pill">?</span></aside>`;
  const deck = `<aside class="side-pile"><span class="pile-label">Talia</span>` +
    `<span class="pile-value">${projected.deckRemaining}</span><span class="muted">kart</span></aside>`;
  return `<div class="board-row"><div class="board">${cols}</div><div class="side-piles">${deck}${removed}</div></div>`;
}

export function renderSeat(seatIndex, projected, data, names, active) {
  const player = data.players[seatIndex];
  const own = projected.seat(seatIndex);
  const hand = own.seenHand
    ? cardList(own.hand, data.cards, { mini: true })
    : `<span class="unknown-pill">${own.handCount} kart</span>`;
  const discards = own.seenDiscards
    ? cardList(own.discards, data.cards, { mini: true })
    : own.hiddenDiscards
      ? `<span class="unknown-pill">${own.hiddenDiscards} nieznane karty</span>`
      : `<span class="empty">—</span>`;
  const secret = secretValue(own.secret, data.cards);
  const tilePlayer = player.id === data.hero ? "hero" : "opp";
  return `<section class="seat-zone${active ? " active" : ""}">` +
    `<div class="seat-identity"><span class="seat-name">${esc(player.name)}</span>` +
    `<div class="seat-score"><strong>${projected.score[seatIndex]}</strong><span>pkt</span>` +
    `<em>${projected.geishas[seatIndex]} gejsze</em></div>` +
    `<div class="tokens">${usedTiles(own.used, data.actions, tilePlayer)}</div></div>` +
    `<div class="piles">` +
    `<div class="pile"><span class="pile-label">Ręka <span class="pile-count">${own.handCount}</span></span>` +
    `<div class="pile-value">${hand}</div></div>` +
    `<div class="pile"><span class="pile-label">Sekret</span><div class="pile-value">${secret}</div></div>` +
    `<div class="pile"><span class="pile-label">Odrzucone</span><div class="pile-value">${discards}</div></div>` +
    `</div></section>`;
}

export function renderKnowledge(projected, selection, data, names) {
  if (projected.truth) {
    return `<section class="knowledge"><h2>Pełna prawda</h2>` +
      `<p class="muted">Widok wszystkich kart z logu — tylko do oceny po fakcie. Przełącz na widok gracza, ` +
      `aby zobaczyć wyłącznie to, co on wiedział.</p></section>`;
  }
  const playerName = names[selection];
  const unseen = projected.unseen || [];
  const other = projected.otherSeat;
  const hidden = projected.opponentHidden || { secret: false, discards: 0 };
  const cards = data.cards.map((info, card) =>
    `<span class="unseen-item card-${card}">${cardFace(card, data.cards, { tiny: true })}` +
    `<span class="unseen-count">×${unseen[card] ?? 0}</span></span>`).join("");
  return `<section class="knowledge"><h2>Co wiedział ${esc(playerName)}</h2>` +
    `<p class="muted">Nieznane karty: ${unseen.reduce((sum, count) => sum + count, 0)} ` +
    `(ręka przeciwnika: ${projected.handCounts[other]}, ukryty sekret: ${hidden.secret ? 1 : 0}, ` +
    `odrzucone przeciwnika: ${hidden.discards}, talia: ${projected.deckRemaining}, pudełko: 1).</p>` +
    `<div class="unseen-grid" title="Liczba nieznanych kopii każdej karty">${cards}</div></section>`;
}

export function stepLabel(step, data, names) {
  const actor = names[step.actor] ? ` · ${names[step.actor]}` : "";
  return `R${step.round} · ${KIND_LABELS[step.kind] || step.kind}${actor}`;
}
