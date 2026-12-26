import { CARD_COUNTS, CARD_INFO, cardFace, esc } from "./ui.js";

function chosenCounts(hand) {
  const counts = Array(7).fill(0);
  hand.forEach((card) => { counts[card] += 1; });
  return counts;
}

function handSlots(hand) {
  const slots = [];
  for (let i = 0; i < 6; i += 1) {
    if (i < hand.length) {
      const info = CARD_INFO[hand[i]];
      slots.push(
        `<button type="button" class="slot filled" data-remove-hand="${i}" title="Usuń kartę z ręki bota" ` +
        `aria-label="Usuń: ${esc(info.color)} gejsza, ${esc(info.item)}, ${info.value} pkt">` +
        `${cardFace(hand[i])}<span class="slot-x">×</span></button>`
      );
    } else {
      slots.push(`<span class="slot empty-slot" aria-hidden="true"></span>`);
    }
  }
  return slots.join("");
}

function picker(hand) {
  const counts = chosenCounts(hand);
  return CARD_COUNTS.map((total, card) => {
    const left = total - counts[card];
    const disabled = left <= 0 || hand.length >= 6;
    const info = CARD_INFO[card];
    return `<button type="button" class="card-choice card-${card}" data-add-hand="${card}" ${disabled ? "disabled" : ""} ` +
      `title="${left > 0 ? `Dodaj: ${esc(info.color)} gejsza, ${esc(info.item)}` : "Brak dostępnych kopii"}">` +
      `<span class="choice-num">${info.value}<small> pkt</small></span>` +
      `<span class="choice-pts">${esc(info.item)} · ${esc(info.color)}</span>` +
      `<span class="choice-left">${left} szt.</span></button>`;
  }).join("");
}

function botSelect(state) {
  const options = state.bots.map((bot) =>
    `<option value="${esc(bot.name)}" ${bot.name === state.setupBot ? "selected" : ""}>` +
    `${esc(bot.name)}${bot.language ? ` — ${esc(bot.language)}` : ""}</option>`).join("");
  const selected = state.bots.find((bot) => bot.name === state.setupBot);
  const source = selected && selected.source ? `<p class="bot-source">${esc(selected.source)}</p>` : "";
  return `<div class="field-group"><label class="field-label" for="bot-select">Bot</label>` +
    `<select id="bot-select" class="select" data-setup-bot>${options}</select>${source}</div>`;
}

function firstPlayerPicker(state) {
  return `<div class="field-group"><span class="field-label">Pierwszy gracz</span>` +
    `<div class="segmented">` +
    `<label><input type="radio" name="setup-first" value="0" data-setup-first ${state.setupFirst === 0 ? "checked" : ""}><span>Przeciwnik</span></label>` +
    `<label><input type="radio" name="setup-first" value="1" data-setup-first ${state.setupFirst === 1 ? "checked" : ""}><span>Bot</span></label>` +
    `</div></div>`;
}

function configureFields(state, nextRound) {
  if (nextRound) {
    const starter = state.session && state.session.first_player === 1 ? "Bot" : "Przeciwnik";
    return `<div class="round-note"><span>Runda ${state.session.round}</span><span>Zaczyna: ${starter}</span></div>`;
  }
  return `<div class="setup-fields">${botSelect(state)}${firstPlayerPicker(state)}</div>`;
}

export function renderSetupForm(state, nextRound = false) {
  const { setupHand, setupBot, busy, formError } = state;
  const ready = setupHand.length === 6 && (nextRound || Boolean(setupBot));
  const eyebrow = nextRound ? "Nowa runda" : "Nowa gra";
  const title = nextRound ? `Ustaw rękę bota na rundę ${state.session.round}` : "Ustaw stół pod debugowanie";
  const lead = "Wybierz 6 kart bota. Wszystkie pozostałe karty trafiają do puli przeciwnika — " +
    "w swoich akcjach może zagrać dowolne z nich.";
  const buttonText = busy ? "Przetwarzam…" : (nextRound ? "Zacznij rundę" : "Rozpocznij grę");
  return `<section class="setup-card${nextRound ? " in-modal" : ""}">` +
    `<p class="eyebrow">${eyebrow}</p><h1>${esc(title)}</h1><p class="lead">${lead}</p>` +
    configureFields(state, nextRound) +
    `<div class="hand-head"><h2>Ręka bota</h2><span class="counter">${setupHand.length} / 6</span></div>` +
    `<div class="hand-slots">${handSlots(setupHand)}</div>` +
    `<div class="card-picker">${picker(setupHand)}</div>` +
    `<p class="pool-note">Pozostałe karty: ${15 - setupHand.length}. Po wybraniu sześciu pula przeciwnika będzie miała 15 kart.</p>` +
    (formError ? `<p class="form-error" role="alert">${esc(formError)}</p>` : "") +
    `<button type="button" class="primary wide" data-start-game ${ready && !busy ? "" : "disabled"}>` +
    `${esc(buttonText)}</button></section>`;
}
