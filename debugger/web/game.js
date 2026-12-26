import { renderHistory, renderLog } from "./log.js";
import { renderPrompt } from "./prompt.js";
import { renderSetupForm } from "./setup.js";
import { ACTIONS, ACTION_ORDER, CARD_INFO, PHASE_LABELS, cardFace, cardName, cardStack, esc, seatName } from "./ui.js";

const OWNER_LABEL = { none: "Wolna gejsza", human: "Przeciwnik", bot: "Bot" };

function usedActions(used) {
  return ACTION_ORDER.map((name) => {
    const done = used.includes(name);
    return `<span class="token ${done ? "used" : ""}">${ACTIONS[name].label}${done ? " ✓" : ""}</span>`;
  }).join("");
}

function renderStack(card, count) {
  if (count === 0) return `<span class="empty">—</span>`;
  const height = 34 + (count - 1) * 5;
  const faces = Array.from({ length: count }, (_, i) =>
    `<span class="stacked-card" style="top:${i * 5}px;z-index:${i + 1}">${cardFace(card, { tiny: true })}</span>`).join("");
  return `<span class="stacked-pile" style="height:${height}px">${faces}</span><span class="stack-count">${count}</span>`;
}

function renderBoard(session) {
  const cols = CARD_INFO.map((info, g) => {
    const owner = session.marks[g];
    const ownerKey = owner === 0 ? "human" : owner === 1 ? "bot" : "none";
    return `<article class="geisha-col card-${g}">` +
      `<div class="geisha-stack opponent">${renderStack(g, session.public.human[g])}</div>` +
      `<div class="geisha-card">` +
      `<header class="geisha-head"><span class="geisha-num">${info.value}<small>pkt</small></span>` +
      `<span class="geisha-meta"><strong>${esc(info.item)}</strong><span>${esc(info.color)}</span></span></header>` +
      `<div class="favor-token owner-${ownerKey}" title="Żeton przychylności: ${OWNER_LABEL[ownerKey]}">花</div>` +
      `<div class="favor-label owner-${ownerKey}">${OWNER_LABEL[ownerKey]}</div>` +
      `</div>` +
      `<div class="geisha-stack bot">${renderStack(g, session.public.bot[g])}</div>` +
      `</article>`;
  }).join("");
  return `<div class="board">${cols}</div>`;
}

function secretContent(card, unknown) {
  if (card !== null && card !== undefined) return cardFace(card, { tiny: true });
  if (unknown) return `<span class="unknown-pill">nieznany</span>`;
  return `<span class="empty">—</span>`;
}

function discardContent(session, side) {
  if (session.discards[side].length) return cardStack(session.discards[side]);
  if (side === "human" && session.unknown.trade_off > 0) {
    return `<span class="unknown-pill">${session.unknown.trade_off} nieznane karty</span>`;
  }
  return `<span class="empty">—</span>`;
}

function pile(label, value, count = "", extra = "") {
  const badge = count ? `<span class="pile-count">${count}</span>` : "";
  return `<div class="pile${extra ? ` ${extra}` : ""}">` +
    `<span class="pile-label"><span>${label}</span>${badge}</span><div class="pile-value">${value}</div></div>`;
}

function renderSeatZone(side, session) {
  const seat = side === "human" ? 0 : 1;
  const name = side === "human" ? "Przeciwnik" : "Bot";
  const active = session.active_player === seat ? " active" : "";
  const secretCount = session.secrets.human !== null || session.unknown.secret ? 1 : 0;
  const discardCount = session.discards.human.length || (session.unknown.trade_off > 0 ? 2 : 0);
  const piles = side === "human"
    ? pile("Ręka", `<span class="pool-size">${session.hands.human.length} kart</span>`, "", "hand-count") +
      pile("Sekret", secretContent(session.secrets.human, session.unknown.secret), `${secretCount}/1`) +
      pile("Odrzucone", discardContent(session, "human"), `${discardCount}/2`)
    : pile("Sekret", secretContent(session.secrets.bot, false)) +
      pile("Odrzucone", discardContent(session, "bot")) +
      pile("Ręka bota", cardStack(session.hands.bot));
  return `<section class="seat-zone ${side}${active}" aria-label="${name}">` +
    `<div class="seat-identity"><span class="seat-name">${name}</span>` +
    `<div class="seat-score"><strong>${session.score[seat]}</strong><span>pkt</span><em>${session.geishas[seat]} gejsze</em></div>` +
    `<div class="tokens">${usedActions(session.used[side])}</div></div>` +
    `<div class="piles">${piles}</div></section>`;
}

function renderDeck(session) {
  const left = session.deck_remaining;
  return `<aside class="deck-area${left === 0 ? " empty" : ""}" aria-label="Talia: ${left} kart">` +
    `<span class="deck-label">Talia</span>` +
    `<div class="deck-stack" aria-hidden="true"><span class="deck-card"></span><span class="deck-card"></span><span class="deck-card"></span><span class="deck-card"></span></div>` +
    `<div class="deck-count"><strong>${left}</strong><span>kart</span></div>` +
    `<span class="deck-note">pozostało w rundzie</span></aside>`;
}

function candidateCountLabel(count) {
  if (count === 1) return "1 możliwa";
  if (count >= 2 && count <= 4) return `${count} możliwe`;
  return `${count} możliwych`;
}

function renderBox(session) {
  const box = session.box;
  if (box.deduced !== null && box.deduced !== undefined) {
    const info = CARD_INFO[box.deduced];
    return `<aside class="box-area deduced" title="W pudełku: ${esc(cardName(box.deduced))}" aria-label="Pudełko: ${esc(cardName(box.deduced))}">` +
      `<span class="deck-label">Pudełko</span>${cardFace(box.deduced)}` +
      `<span class="box-name">${esc(info.item)}<small>${esc(info.color)}</small></span>` +
      `<span class="box-caption">wydedukowana</span></aside>`;
  }
  const names = box.candidates.map((card) => cardName(card)).join(", ");
  const badges = box.candidates.map((card) =>
    `<span class="candidate card-${card}" title="${esc(cardName(card))}">${CARD_INFO[card].value}</span>`).join("");
  const note = box.candidates.length ? candidateCountLabel(box.candidates.length) : "brak danych";
  const title = names ? `Możliwe karty w pudełku: ${names}` : "Nie da się ustalić karty w pudełku";
  return `<aside class="box-area" title="${esc(title)}" aria-label="Pudełko: karta jeszcze nieustalona">` +
    `<span class="deck-label">Pudełko</span>` +
    `<span class="card-face card-unknown box-face"><span class="card-num">?</span><span class="card-pts">w pudełku</span></span>` +
    `<div class="box-candidates">${badges}</div><span class="box-note">${note}</span>` +
    `<span class="box-caption">dedukcja</span></aside>`;
}

export function renderGame(session, ui) {
  const phase = session.phase;
  const bot = session.bot;
  const status = phase === "bot_draw" && ui.busy ? "Bot myśli" : PHASE_LABELS[phase] || phase;
  const modal = phase === "setup"
    ? `<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true">${renderSetupForm(ui, true)}</div></div>`
    : "";
  return `<div class="game-shell">` +
    `<header class="topbar"><div class="brand"><span class="brand-mark">花</span><div><strong>Hanamikoji Debugger</strong>` +
    `<span class="sub">podgląd decyzji bota</span></div></div>` +
    `<div class="topbar-right"><span class="round-tag">Runda ${session.round} · ${esc(bot.name)}${bot.version ? ` v${esc(bot.version)}` : ""} · limit ${session.timeout_s} s</span>` +
    `<span class="status-pill phase-${phase}">${esc(status)}</span>` +
    `<button type="button" class="ghost" data-undo ${session.can_undo && !ui.busy ? "" : "disabled"}>Cofnij</button>` +
    `<button type="button" class="ghost" data-new-game>Nowa gra</button></div></header>` +
    `<div class="workspace"><main class="table-column">` +
    `<section class="table-scene">${renderSeatZone("human", session)}` +
    `<div class="board-row"><div class="board-wrap">${renderBoard(session)}</div>` +
    `<div class="right-piles">${renderDeck(session)}${renderBox(session)}</div></div>` +
    `${renderSeatZone("bot", session)}</section>` +
    renderPrompt(session, ui) + `</main>` +
    `<aside class="side-panel">` +
    `<section class="side-section"><div class="section-title"><h2>Runda ${session.round}</h2><span class="table-hint">${esc(seatName(session.first_player))} zaczyna</span></div>${renderHistory(session)}</section>` +
    `<section class="side-section"><div class="section-title"><h2>Decyzje bota</h2><span class="table-hint">${session.log.length} ${session.log.length === 1 ? "wpis" : "wpisów"}</span></div>${renderLog(session, ui.expandedLog)}</section>` +
    `</aside></div>${modal}</div>`;
}
