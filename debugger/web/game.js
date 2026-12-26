import { renderHistory, renderLog } from "./log.js";
import { renderPrompt } from "./prompt.js";
import { renderSetupForm } from "./setup.js";
import { ACTIONS, ACTION_ORDER, CARD_INFO, PHASE_LABELS, cardFace, cardStack, esc, seatName } from "./ui.js";

const OWNER_LABEL = { 0: "Twój znacznik", 1: "Znacznik bota" };

function pips(count, side) {
  if (count === 0) return `<span class="empty">—</span>`;
  return Array.from({ length: count }, () => `<span class="pip ${side}"></span>`).join("");
}

function renderBoard(session) {
  const cols = CARD_INFO.map((info, g) => {
    const owner = session.marks[g];
    const ownerClass = owner === 0 ? "owner-human" : owner === 1 ? "owner-bot" : "owner-none";
    return `<article class="geisha-col card-${g}">` +
      `<header class="geisha-head"><span class="geisha-num">${info.value}<small>pkt</small></span>` +
      `<span class="geisha-meta"><strong>${esc(info.item)}</strong><span>${esc(info.color)}</span></span></header>` +
      `<div class="geisha-owner ${ownerClass}">${OWNER_LABEL[owner] || "Wolna gejsza"}</div>` +
      `<div class="geisha-row human"><span class="row-label">Ty <strong>${session.public.human[g]}</strong></span><span class="pips">${pips(session.public.human[g], "human")}</span></div>` +
      `<div class="geisha-row bot"><span class="row-label">Bot <strong>${session.public.bot[g]}</strong></span><span class="pips">${pips(session.public.bot[g], "bot")}</span></div>` +
      `</article>`;
  }).join("");
  return `<div class="board">${cols}</div>`;
}

function hiddenBlock(label, content) {
  return `<div class="hidden-block"><span class="hidden-label">${label}</span><div class="hidden-value">${content}</div></div>`;
}

function renderHidden(session) {
  const secret = (card) => (card === null || card === undefined ? `<span class="empty">—</span>` : cardFace(card, { tiny: true }));
  return `<section class="hidden-panel">` +
    `<div class="section-title"><h2>Podgląd ukrytych kart</h2><span class="debug-tag">tylko debugger</span></div>` +
    `<div class="hidden-grid">` +
    hiddenBlock("Ręka bota", cardStack(session.hands.bot)) +
    hiddenBlock("Sekret bota", secret(session.secrets.bot)) +
    hiddenBlock("Odrzucone bota", cardStack(session.discards.bot)) +
    hiddenBlock("Twój sekret", secret(session.secrets.human)) +
    hiddenBlock("Twoje odrzucone", cardStack(session.discards.human)) +
    hiddenBlock("Usunięta karta", secret(session.removed)) +
    `</div></section>`;
}

function usedActions(used) {
  return ACTION_ORDER.map((name) => {
    const done = used.includes(name);
    return `<span class="token ${done ? "used" : ""}">${ACTIONS[name].label}${done ? " ✓" : ""}</span>`;
  }).join("");
}

function scoreboard(session) {
  const bot = session.bot;
  return `<section class="scoreboard">` +
    `<div class="player-score human"><span class="player-name">Ty</span><div class="score-value"><strong>${session.score[0]}</strong><span>pkt</span></div>` +
    `<span class="score-meta">${session.geishas[0]} gejsze</span></div>` +
    `<div class="table-meta"><span>Runda ${session.round}</span><span class="bot-name">${esc(bot.name)}${bot.version ? ` v${esc(bot.version)}` : ""}</span>` +
    `<span>limit ${session.timeout_s} s</span></div>` +
    `<div class="player-score bot"><span class="player-name">Bot</span><div class="score-value"><strong>${session.score[1]}</strong><span>pkt</span></div>` +
    `<span class="score-meta">${session.geishas[1]} gejsze</span><div class="tokens">${usedActions(session.used.bot)}</div></div>` +
    `</section>`;
}


export function renderGame(session, ui) {
  const phase = session.phase;
  const status = phase === "bot_draw" && ui.busy ? "Bot myśli" : PHASE_LABELS[phase] || phase;
  const modal = phase === "setup"
    ? `<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true">${renderSetupForm(ui, true)}</div></div>`
    : "";
  return `<div class="game-shell">` +
    `<header class="topbar"><div class="brand"><span class="brand-mark">花</span><div><strong>Hanamikoji Debugger</strong>` +
    `<span class="sub">podgląd decyzji bota</span></div></div>` +
    `<div class="topbar-right"><span class="status-pill phase-${phase}">${esc(status)}</span>` +
    `<button type="button" class="ghost" data-new-game>Nowa gra</button></div></header>` +
    `<div class="workspace"><main class="table-column">` +
    scoreboard(session) +
    `<section class="board-panel"><div class="section-title"><h2>Stół</h2><span class="table-hint">2 · 2 · 2 · 3 · 3 · 4 · 5 pkt — gejszę wskazują kolor i przedmiot</span></div>${renderBoard(session)}</section>` +
    renderHidden(session) + renderPrompt(session, ui) + `</main>` +
    `<aside class="side-panel">` +
    `<section class="side-section"><div class="section-title"><h2>Runda ${session.round}</h2><span class="table-hint">${seatName(session.first_player)} zaczyna</span></div>${renderHistory(session)}</section>` +
    `<section class="side-section"><div class="section-title"><h2>Decyzje bota</h2><span class="table-hint">${session.log.length} ${session.log.length === 1 ? "wpis" : "wpisów"}</span></div>${renderLog(session, ui.expandedLog)}</section>` +
    `</aside></div>${modal}</div>`;
}
