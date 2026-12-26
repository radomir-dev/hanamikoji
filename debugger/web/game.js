import { renderHidden } from "./hidden.js";
import { renderHistory, renderLog } from "./log.js";
import { renderPrompt } from "./prompt.js";
import { renderSetupForm } from "./setup.js";
import { ACTIONS, ACTION_ORDER, CARD_INFO, PHASE_LABELS, cardFace, cardName, cardStack, esc, seatName, themeToggle } from "./ui.js";

const OWNER_LABEL = { none: "Wolna gejsza", human: "Przeciwnik", bot: "Bot" };

function usedActions(side, used) {
  const player = side === "human" ? "opp" : "bot";
  return ACTION_ORDER.map((name, index) => {
    const done = used.includes(name);
    const tileAction = name === "trade_off" ? "discard" : name;
    const label = ACTIONS[name].label;
    return `<span class="tile" data-action="${tileAction}" data-player="${player}" data-used="${done}" ` +
      `role="img" aria-label="${esc(label)}" title="${esc(label)}"><b>${index + 1}</b></span>`;
  }).join("");
}

function renderStack(card, count) {
  if (count === 0) return `<span class="empty">—</span>`;
  const height = 39 + (count - 1) * 5;
  const faces = Array.from({ length: count }, (_, i) =>
    `<span class="stacked-card" style="top:${i * 5}px;z-index:${i + 1}">${cardFace(card, { tiny: true })}</span>`).join("");
  return `<span class="stacked-pile" style="height:${height}px">${faces}</span><span class="stack-count">${count}</span>`;
}

function geishaFlag(info, end = false) {
  return `<span class="flag${end ? " end" : ""}"${end ? ' aria-hidden="true"' : ""}>` +
    `<b>${info.value}</b><i lang="zh-Hant">${esc(info.flag)}</i></span>`;
}

function renderBoard(session) {
  const cols = CARD_INFO.map((info, g) => {
    const owner = session.marks[g];
    const ownerKey = owner === 0 ? "human" : owner === 1 ? "bot" : "none";
    const favor = owner === 0 ? "opp" : owner === 1 ? "me" : "none";
    const favorLabel = `Żeton przychylności: ${OWNER_LABEL[ownerKey]}`;
    return `<article class="geisha-col card-${g}">` +
      `<div class="geisha-stack opponent">${renderStack(g, session.public.human[g])}</div>` +
      `<div class="geisha-card" data-favor="${favor}" aria-label="${esc(cardName(g))}, ${OWNER_LABEL[ownerKey]}">` +
      geishaFlag(info) + geishaFlag(info, true) +
      `<span class="favor-token" role="img" aria-label="${favorLabel}" title="${favorLabel}"></span>` +
      `</div>` +
      `<div class="geisha-stack bot">${renderStack(g, session.public.bot[g])}</div>` +
      `</article>`;
  }).join("");
  return `<div class="board">${cols}</div>`;
}

function unknownCards(count) {
  return `<span class="card-stack">${Array.from({ length: count }, () => cardFace(null, { mini: true })).join("")}</span>`;
}

function secretContent(card, unknown) {
  if (card !== null && card !== undefined) return cardFace(card, { mini: true });
  if (unknown) return unknownCards(1);
  return `<span class="empty">—</span>`;
}

function discardContent(session, side) {
  if (session.discards[side].length) return cardStack(session.discards[side], { mini: true });
  if (side === "human" && session.unknown.trade_off > 0) return unknownCards(session.unknown.trade_off);
  return `<span class="empty">—</span>`;
}

function cardCountLabel(count) {
  if (count === 1) return "1 karta";
  if (count >= 2 && count <= 4) return `${count} karty`;
  return `${count} kart`;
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
    ? pile("Sekret", secretContent(session.secrets.human, session.unknown.secret), `${secretCount}/1`, "secret-pile") +
      pile("Odrzucone", discardContent(session, "human"), `${discardCount}/2`, "discard-pile") +
      pile("Ręka", session.hand_counts.human ? unknownCards(session.hand_counts.human) : `<span class="empty">—</span>`,
        cardCountLabel(session.hand_counts.human), "hand-pile")
    : pile("Sekret", secretContent(session.secrets.bot, false), "", "secret-pile") +
      pile("Odrzucone", discardContent(session, "bot"), "", "discard-pile") +
      pile("Ręka bota", cardStack(session.hands.bot, { mini: true }), "", "hand-pile");
  return `<section class="seat-zone ${side}${active}" aria-label="${name}">` +
    `<div class="seat-identity"><span class="seat-name">${name}</span>` +
    `<div class="seat-identity-main">` +
    `<div class="seat-score"><strong>${session.score[seat]}</strong><span>pkt</span><em>${session.geishas[seat]} gejsze</em></div>` +
    `<div class="tokens">${usedActions(side, session.used[side])}</div></div></div>` +
    `<div class="piles">${piles}</div></section>`;
}

function boxPercent(view, card) {
  const item = view.candidates.find((candidate) => candidate.card === card);
  return item ? item.percent : 0;
}

function renderBoxPanel(session) {
  const box = session.box;
  const rows = CARD_INFO.map((info, card) => {
    const bot = boxPercent(box.bot, card);
    const opponent = boxPercent(box.opponent, card);
    const zero = bot === 0 && opponent === 0;
    const botTitle = `Bot: ${bot}% (${box.bot.candidates.find((c) => c.card === card)?.count ?? 0} z ${box.bot.total} nieznanych)`;
    const oppTitle = `Przeciwnik: ${opponent}% (${box.opponent.candidates.find((c) => c.card === card)?.count ?? 0} z ${box.opponent.total} nieznanych)`;
    return `<li class="box-prob-row${zero ? " zero" : ""}">` +
      `<span class="box-prob-card">${cardFace(card, { mini: true })}` +
      `<span class="box-prob-name"><strong>${esc(info.item)}</strong><small>${info.value} pkt</small></span></span>` +
      `<span class="box-prob-pct${bot === 100 ? " certain" : ""}" title="${esc(botTitle)}">${bot}%</span>` +
      `<span class="box-prob-pct${opponent === 100 ? " certain" : ""}" title="${esc(oppTitle)}">${opponent}%</span></li>`;
  }).join("");
  return `<section class="side-section" aria-label="Spalona" hidden>` +
    `<div class="section-title"><h2>Spalona</h2><span class="table-hint">szansa z nieznanych kart</span></div>` +
    `<div class="box-prob-head"><span>Karta</span><span>Bot</span><span>Przeciwnik</span></div>` +
    `<ol class="box-prob-list">${rows}</ol></section>`;
}

export function renderGame(session, ui) {
  const phase = session.phase;
  const bot = session.bot;
  const status = (phase === "bot_draw" || phase === "bot_action") && ui.busy ? "Bot myśli" : PHASE_LABELS[phase] || phase;
  const modal = phase === "setup"
    ? `<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true">${renderSetupForm(ui, true)}</div></div>`
    : "";
  return `<div class="game-shell">` +
    `<header class="topbar"><div class="brand"><span class="brand-mark">花</span><div><strong>Hanamikoji Debugger</strong>` +
    `<span class="sub">podgląd decyzji bota</span></div></div>` +
    `<div class="topbar-right"><span class="round-tag">Runda ${session.round} · ${esc(bot.name)}${bot.version ? ` v${esc(bot.version)}` : ""} · limit ${session.timeout_s} s</span>` +
    `<span class="status-pill phase-${phase}">${esc(status)}</span>` +
    themeToggle() +
    `<button type="button" class="ghost" data-undo ${session.can_undo && !ui.busy ? "" : "disabled"}>Cofnij</button>` +
    `<button type="button" class="ghost" data-new-game>Nowa gra</button></div></header>` +
    `<div class="workspace"><main class="table-column">` +
    `<section class="table-scene">${renderSeatZone("human", session)}` +
    `<div class="board-row"><div class="board-wrap">${renderBoard(session)}</div></div>` +
    `${renderSeatZone("bot", session)}</section>` +
    renderPrompt(session, ui) + `</main>` +
    `<aside class="side-panel">` +
    renderBoxPanel(session) +
    `<section class="side-section"><div class="section-title"><h2>Runda ${session.round}</h2><span class="table-hint">${esc(seatName(session.first_player))} zaczyna</span></div>${renderHistory(session)}</section>` +
    renderHidden(session) +
    `<section class="side-section"><div class="section-title"><h2>Decyzje bota</h2><span class="table-hint">${session.log.length} ${session.log.length === 1 ? "wpis" : "wpisów"}</span></div>${renderLog(session, ui.expandedLog)}</section>` +
    `</aside></div>${modal}</div>`;
}
