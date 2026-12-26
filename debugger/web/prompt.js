import { ACTIONS, ACTION_ORDER, cardFace, cardName, esc, logSummary } from "./ui.js";

function poolCard(card, badge, attr, disabled, title) {
  return `<button type="button" class="pool-card" ${attr} ${disabled ? "disabled" : ""} title="${esc(title)}">` +
    `${cardFace(card)}<span class="pool-count">${esc(badge)}</span></button>`;
}

function drawPrompt(session) {
  const counts = Array(7).fill(0);
  session.hands.human.forEach((card) => { counts[card] += 1; });
  const buttons = counts.map((count, card) => count > 0
    ? poolCard(card, `×${count}`, `data-draw-card="${card}"`, false, `Bot dobiera kartę: ${cardName(card)}`)
    : "").join("");
  return `<h2>Tura bota: wybierz kartę, którą dobiera</h2>` +
    `<p class="prompt-lead">Karta trafi do ręki bota, a on od razu wybierze swoją akcję.</p>` +
    `<div class="pool-grid">${buttons}</div>`;
}

function removeSlots(cards, slots, offset = 0) {
  const items = [];
  for (let i = 0; i < slots; i += 1) {
    if (i < cards.length) {
      const card = cards[i];
      items.push(`<button type="button" class="slot filled" data-remove-selected="${i + offset}" title="Usuń kartę">` +
        `${cardFace(card, { tiny: true })}<span class="slot-x">×</span></button>`);
    } else {
      items.push(`<span class="slot empty-slot" aria-hidden="true"></span>`);
    }
  }
  return items.join("");
}

function selectionBox(actionName, selected) {
  if (actionName === "competition") {
    return `<div class="comp-groups">` +
      `<div class="group-box"><span class="group-title">Grupa A</span><div class="group-slots">${removeSlots(selected.slice(0, 2), 2, 0)}</div></div>` +
      `<div class="group-box"><span class="group-title">Grupa B</span><div class="group-slots">${removeSlots(selected.slice(2, 4), 2, 2)}</div></div>` +
      `</div>`;
  }
  return `<div class="selected-row">${removeSlots(selected, ACTIONS[actionName].needs, 0)}</div>`;
}

const ACTION_HINTS = {
  secret: "Sekret: karta pozostaje zakryta do końca rundy. Bot nie zna jej aż do ujawnienia.",
  trade_off: "Eliminacja: dwie karty są odrzucane zakryte. Bot nigdy nie poznaje, które to karty.",
  gift: "Kompromis: bot wybierze jedną z trzech kart, pozostałe dwie trafią do przeciwnika.",
  competition: "Podwójny Podarunek: podziel cztery karty na dwie grupy; bot wybierze jedną grupę dla siebie.",
};

function humanActionPrompt(session, ui) {
  const used = new Set(session.used.human);
  const actionName = ACTIONS[ui.selectedAction] && session.available_actions.includes(ui.selectedAction)
    ? ui.selectedAction
    : (ACTION_ORDER.find((name) => session.available_actions.includes(name)) || null);
  const selected = ui.selectedCards;
  const tabs = ACTION_ORDER.map((name, index) => {
    const info = ACTIONS[name];
    const disabled = used.has(name);
    const selected = name === actionName;
    const tileAction = name === "trade_off" ? "discard" : name;
    return `<button type="button" class="action-tile${selected ? " active" : ""}" data-pick-action="${name}" ` +
      `${disabled ? "disabled" : ""} aria-pressed="${selected}" aria-label="${esc(info.label)}" title="${esc(info.label)}">` +
      `<span class="tile" data-action="${tileAction}" data-player="opp" data-used="${disabled}"><b>${index + 1}</b></span></button>`;
  }).join("");
  if (!actionName) {
    return `<h2>Tura przeciwnika</h2><p class="prompt-lead">Wszystkie akcje w tej rundzie są już użyte.</p>`;
  }
  const needs = ACTIONS[actionName].needs;
  if (actionName === "secret" || actionName === "trade_off") {
    const countLabel = needs === 1 ? "1 karta ukryta" : "2 karty ukryte";
    return `<div class="prompt-head"><h2>Tura przeciwnika</h2><span class="counter">${countLabel}</span></div>` +
      `<div class="action-tabs">${tabs}</div>` +
      `<p class="prompt-lead">${ACTION_HINTS[actionName]}</p>` +
      `<div class="prompt-actions"><button type="button" class="primary" data-submit-action>Wykonaj: ${ACTIONS[actionName].label}</button></div>`;
  }
  const counts = Array(7).fill(0);
  session.hands.human.forEach((card) => { counts[card] += 1; });
  const picked = Array(7).fill(0);
  selected.forEach((card) => { picked[card] += 1; });
  const poolButtons = counts.map((count, card) => {
    const left = count - picked[card];
    if (count === 0) return "";
    const disabled = left <= 0 || selected.length >= needs;
    return poolCard(card, `zostało ${left}`, `data-add-card="${card}"`, disabled, `Dodaj do akcji: ${cardName(card)}`);
  }).join("");
  const ready = selected.length === needs;
  return `<div class="prompt-head"><h2>Tura przeciwnika</h2><span class="counter">${selected.length} / ${needs} kart</span></div>` +
    `<div class="action-tabs">${tabs}</div>` +
    `<p class="prompt-lead">${ACTION_HINTS[actionName]}</p>` +
    selectionBox(actionName, selected) +
    `<div class="pool-grid">${poolButtons}</div>` +
    `<div class="prompt-actions"><button type="button" class="ghost" data-clear-selection ${selected.length ? "" : "disabled"}>Wyczyść</button>` +
    `<button type="button" class="primary" data-submit-action ${ready ? "" : "disabled"}>Wykonaj: ${ACTIONS[actionName].label}</button></div>`;
}

function revealPrompt(session) {
  const counts = Array(7).fill(0);
  session.hands.human.forEach((card) => { counts[card] += 1; });
  const buttons = counts.map((count, card) => count > 0
    ? poolCard(card, `×${count}`, `data-reveal-card="${card}"`, false, `Ujawnij jako Sekret: ${cardName(card)}`)
    : "").join("");
  return `<h2>Ujawnij Sekret przeciwnika</h2>` +
    `<p class="prompt-lead">Sekret był zagrany jako zakryta karta. Wybierz kartę z pozostałej puli, która była ukryta — ` +
    `bot podejmował decyzje, nie znając jej.</p>` +
    `<div class="pool-grid">${buttons}</div>`;
}

function offerPrompt(session) {
  const pending = session.pending;
  if (pending.kind === "gift") {
    const buttons = pending.cards.map((card, index) =>
      `<button type="button" class="offer-button" data-choose-offer="${index}" title="Przyjmij tę kartę">` +
      `${cardFace(card)}<span>Wybierz</span></button>`).join("");
    return `<h2>Bot oferuje Kompromis</h2><p class="prompt-lead">Wybierz kartę, którą przyjmuje przeciwnik. Pozostałe dwie trafią do bota.</p>` +
      `<div class="offer-row">${buttons}</div>`;
  }
  const buttons = pending.groups.map((group, index) =>
    `<button type="button" class="offer-button group-offer" data-choose-offer="${index}" title="Przyjmij tę grupę">` +
    `<span class="offer-group">${group.map((c) => cardFace(c, { tiny: true })).join("")}</span><span>Grupa ${index === 0 ? "A" : "B"}</span></button>`).join("");
  return `<h2>Bot oferuje Podwójny Podarunek</h2><p class="prompt-lead">Wybierz grupę, którą przyjmuje przeciwnik. Druga grupa trafi do bota.</p>` +
    `<div class="offer-row">${buttons}</div>`;
}

function endPrompt(session) {
  if (session.phase === "error") {
    return `<h2>Bot zgłosił błąd</h2><p class="prompt-lead">Partia została zatrzymana. Poniżej znajduje się komunikat błędu.</p>` +
      `<pre class="error-box">${esc(session.error)}</pre>` +
      `<div class="prompt-actions"><button type="button" class="primary" data-new-game>Nowa gra</button></div>`;
  }
  const winner = session.winner;
  const title = winner === -1 ? "Remis" : winner === 0 ? "Wygrywa przeciwnik" : "Wygrywa bot";
  const detail = winner === -1 ? "Nikt nie zdobył przewagi." : (winner === 0 ? "Przeciwnik zdobywa wymaganą przewagę." : `${session.bot.name} zdobywa wymaganą przewagę.`);
  return `<h2>Koniec gry — ${title}</h2>` +
    `<p class="prompt-lead">${esc(detail)} Wynik: ${session.score[0]} : ${session.score[1]} pkt, gejsze ${session.geishas[0]} : ${session.geishas[1]}.</p>` +
    `<div class="prompt-actions"><button type="button" class="primary" data-new-game>Nowa gra</button></div>`;
}

function latestBotBanner(session) {
  const entry = session.log[session.log.length - 1];
  if (!entry) return "";
  const label = entry.kind === "choose_action" ? "Bot wybrał akcję" : "Bot odpowiedział na ofertę";
  return `<div class="bot-announcement"><span class="announce-label">${label}</span>` +
    `<span class="announce-body">${logSummary(entry)}</span></div>`;
}

export function renderPrompt(session, ui) {
  if (ui.busy) {
    return `<section class="prompt busy"><span class="spinner" aria-hidden="true"></span><p>${esc(ui.busyText || "Bot myśli…")}</p></section>`;
  }
  let content = session.notice ? `<p class="prompt-notice" role="status">${esc(session.notice)}</p>` : "";
  if (session.phase !== "error" && session.phase !== "setup") content += latestBotBanner(session);
  let extraClass = "";
  if (session.phase === "bot_draw") content += drawPrompt(session);
  else if (session.phase === "human_action") content += humanActionPrompt(session, ui);
  else if (session.phase === "human_choice") content += offerPrompt(session);
  else if (session.phase === "reveal_secret") content += revealPrompt(session);
  else if (session.phase === "game_over" || session.phase === "error") { content += endPrompt(session); extraClass = " end-prompt"; }
  else content += `<h2>Nowa runda</h2><p class="prompt-lead">Wybierz rękę bota, aby kontynuować.</p>`;
  if (ui.actionError) content += `<p class="form-error" role="alert">${esc(ui.actionError)}</p>`;
  return `<section class="prompt ${extraClass}">${content}</section>`;
}
