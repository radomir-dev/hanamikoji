import { ACTIONS, ACTION_ORDER, cardFace, cardName, esc } from "./ui.js";

function poolCard(card, badge, attr, disabled, title) {
  const count = badge ? `<span class="pool-count">${esc(badge)}</span>` : "";
  return `<button type="button" class="pool-card" ${attr} ${disabled ? "disabled" : ""} title="${esc(title)}">` +
    `${cardFace(card)}${count}</button>`;
}

function drawPrompt(session, ui) {
  const counts = Array(7).fill(0);
  session.hands.human.forEach((card) => { counts[card] += 1; });
  const picked = ui.drawChoice !== null && counts[ui.drawChoice] > 0 ? ui.drawChoice : null;
  const buttons = counts.map((count, card) => count > 0
    ? `<button type="button" class="draw-card${picked === card ? " selected" : ""}" data-draw-card="${card}" ` +
      `aria-pressed="${picked === card}" title="Bot dobiera kartę: ${esc(cardName(card))}">${cardFace(card)}</button>`
    : "").join("");
  return `<h2>Dobierz kartę</h2>` +
    `<div class="draw-grid">${buttons}</div>` +
    `<div class="prompt-actions"><button type="button" class="primary" data-confirm-draw ${picked === null ? "disabled" : ""}>Zatwierdź</button></div>`;
}

function botActionPrompt(session) {
  return `<h2>Bot gotowy do policzenia ruchu</h2>` +
    `<p class="prompt-lead">Dobrana karta jest już w ręce bota. Zatwierdź, aby bot policzył swoją akcję.</p>` +
    `<div class="prompt-actions"><button type="button" class="ghost" data-undo ${session.can_undo ? "" : "disabled"}>Cofnij</button>` +
    `<button type="button" class="primary" data-calculate-bot>Policz ruch bota</button></div>`;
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
  const optionalHidden = actionName === "secret" || actionName === "trade_off";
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
  const counter = `${selected.length} / ${needs} kart`;
  const ready = selected.length === needs || (optionalHidden && selected.length === 0);
  return `<div class="prompt-head"><h2>Tura przeciwnika</h2><span class="counter">${counter}</span></div>` +
    `<div class="action-body">` +
    `<div class="action-top"><div class="action-tabs">${tabs}</div>` +
    `<div class="action-selection">${selectionBox(actionName, selected)}</div></div>` +
    `<div class="action-deck"><div class="pool-grid">${poolButtons}</div></div>` +
    `</div>` +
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

function offerPrompt(session, ui) {
  const pending = session.pending;
  const choice = Number.isInteger(ui.offerChoice) ? ui.offerChoice : null;
  const selected = (index) => index === choice ? " selected" : "";
  let title;
  let buttons;
  if (pending.kind === "gift") {
    title = "Bot oferuje Kompromis - Co wybiera przeciwnik?";
    buttons = pending.cards.map((card, index) =>
      `<button type="button" class="offer-button${selected(index)}" data-pick-offer="${index}" aria-pressed="${index === choice}" title="Przyjmij tę kartę">` +
      `${cardFace(card)}<span>Wybierz</span></button>`).join("");
  } else {
    title = "Bot oferuje Podwójny Podarunek - co wybiera przeciwnik?";
    buttons = pending.groups.map((group, index) =>
      `<button type="button" class="offer-button group-offer${selected(index)}" data-pick-offer="${index}" aria-pressed="${index === choice}" title="Przyjmij tę grupę">` +
      `<span class="offer-group">${group.map((c) => cardFace(c, { tiny: true })).join("")}</span><span>Grupa ${index === 0 ? "A" : "B"}</span></button>`).join("");
  }
  return `<h2>${esc(title)}</h2>` +
    `<div class="offer-row">${buttons}</div>` +
    `<div class="prompt-actions"><button type="button" class="primary" data-confirm-offer ${choice === null ? "disabled" : ""}>Zatwierdź</button></div>`;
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

export function renderPrompt(session, ui) {
  if (ui.busy) {
    return `<section class="prompt busy"><span class="spinner" aria-hidden="true"></span><p>${esc(ui.busyText || "Bot myśli…")}</p></section>`;
  }
  let content = session.notice ? `<p class="prompt-notice" role="status">${esc(session.notice)}</p>` : "";
  let extraClass = "";
  if (session.phase === "bot_draw") { content += drawPrompt(session, ui); extraClass = " draw-prompt"; }
  else if (session.phase === "bot_action") content += botActionPrompt(session);
  else if (session.phase === "human_action") { content += humanActionPrompt(session, ui); extraClass = " action-prompt"; }
  else if (session.phase === "human_choice") content += offerPrompt(session, ui);
  else if (session.phase === "reveal_secret") content += revealPrompt(session);
  else if (session.phase === "game_over" || session.phase === "error") { content += endPrompt(session); extraClass = " end-prompt"; }
  else content += `<h2>Nowa runda</h2><p class="prompt-lead">Wybierz rękę bota, aby kontynuować.</p>`;
  if (ui.actionError) content += `<p class="form-error" role="alert">${esc(ui.actionError)}</p>`;
  return `<section class="prompt ${extraClass}">${content}</section>`;
}
