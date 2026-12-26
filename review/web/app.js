import {
  KIND_LABELS, cardFace, describeStep, esc, renderBoard, renderKnowledge, renderSeat, stepLabel,
} from "./ui.js";
import { renderEvaluation } from "./evaluation.js";

const THEME_KEY = "hanamikoji-theme";
const app = document.getElementById("app");
const state = { data: null, index: 0, selection: null, mode: null, error: "" };

function toggleTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem(THEME_KEY, next); } catch { /* storage unavailable */ }
}

function themeToggle() {
  return `<button type="button" class="ghost theme-toggle" data-theme-toggle title="Przełącz motyw" aria-label="Przełącz motyw">` +
    `<span class="to-dark">Ciemny</span><span class="to-light">Jasny</span></button>`;
}

function namesFor(data) {
  return Object.fromEntries(data.players.map((player) => [player.id, player.name]));
}

function defaultMode(step) {
  return (step.kind === "action" || step.kind === "response") && step.before ? "before" : "after";
}

function project(step, mode, selection, data) {
  const snapshot = mode === "before" && step.before ? step.before : step.after;
  if (selection === "truth") {
    const truth = snapshot.truth;
    return {
      truth: true, marks: truth.marks, score: truth.score, geishas: truth.geishas,
      public: truth.public, pending: truth.pending, handCounts: truth.hands.map((hand) => hand.length),
      deckRemaining: truth.deck_remaining, removed: truth.removed,
      seat: (seat) => ({
        seenHand: true, hand: truth.hands[seat], handCount: truth.hands[seat].length,
        seenDiscards: true, discards: truth.discards[seat], hiddenDiscards: 0,
        used: truth.used[seat], secret: truth.secrets[seat],
      }),
    };
  }
  const view = snapshot.views[selection];
  const selectedSeat = data.players.findIndex((player) => player.id === selection);
  const otherSeat = 1 - selectedSeat;
  const geishas = [0, 1].map((seat) => view.geisha_owner.filter((owner) => owner === seat).length);
  return {
    truth: false, marks: view.geisha_owner, score: view.score, geishas, public: view.public,
    pending: view.pending, handCounts: view.hand_counts, deckRemaining: view.draw_pile_remaining,
    unseen: view.unseen_counts, opponentHidden: view.opponent_hidden, otherSeat,
    activePlayer: view.active_player,
    seat: (seat) => {
      const own = seat === selectedSeat;
      let secret = null;
      if (own) secret = view.secret;
      else if (view.secrets_revealed) secret = (view.revealed_secrets || [])[seat] ?? null;
      else if (view.opponent_hidden.secret) secret = "?";
      return {
        seenHand: own, hand: own ? view.hand : null, handCount: view.hand_counts[seat],
        seenDiscards: own, discards: own ? view.discards : [],
        hiddenDiscards: own ? 0 : view.opponent_hidden.discards,
        used: view.actions_used[seat], secret,
      };
    },
  };
}

function pendingHtml(pending, data, names) {
  if (!pending) return "";
  const cards = data.cards;
  const cardList = (list) => `<span class="card-stack">${[...list].sort((a, b) => a - b)
    .map((card) => cardFace(card, cards)).join("")}</span>`;
  const offerer = names[pending.offerer] || pending.offerer;
  if (pending.kind === "gift") {
    return `<div class="pending-offer"><strong>${esc(offerer)} oferuje Kompromis</strong>` +
      `${cardList(pending.cards)}<span class="muted">Drugi gracz wybiera 1 kartę.</span></div>`;
  }
  const groups = pending.groups.map((group) => `<span class="offer-group">${cardList(group)}</span>`)
    .join(`<span class="muted">albo</span>`);
  return `<div class="pending-offer"><strong>${esc(offerer)} oferuje Podwójny Podarunek</strong>` +
    `${groups}<span class="muted">Drugi gracz wybiera zestaw.</span></div>`;
}

function renderStepList(data, names) {
  const rounds = [];
  for (const step of data.steps) {
    if (!rounds.length || rounds[rounds.length - 1].number !== step.round) {
      rounds.push({ number: step.round, steps: [] });
    }
    rounds[rounds.length - 1].steps.push(step);
  }
  return rounds.map((round) => `<div class="round-group"><h3>Runda ${round.number}</h3>` +
    round.steps.map((step) => `<button type="button" class="step-item${step.index - 1 === state.index ? " active" : ""}" ` +
      `data-step="${step.index - 1}"><span class="step-no">${step.index}</span>` +
      `<span>${esc(stepLabel(step, data, names))}</span></button>`).join("") + `</div>`).join("");
}

function renderViewToggle(data, names) {
  const options = data.players.map((player) => ({
    value: player.id, label: player.name,
  })).concat([{ value: "truth", label: "Pełna prawda" }]);
  return `<div class="segmented" role="group" aria-label="Widok wiedzy">` +
    options.map((option) => `<button type="button" data-view="${esc(option.value)}" ` +
      `class="${state.selection === option.value ? "active" : ""}" aria-pressed="${state.selection === option.value}">` +
      `${esc(option.label)}</button>`).join("") + `</div>`;
}

function render() {
  const data = state.data;
  if (state.error) {
    app.innerHTML = `<div class="fatal-error"><h1>Nie udało się wczytać logu</h1><p>${esc(state.error)}</p></div>`;
    return;
  }
  const names = namesFor(data);
  const steps = data.steps;
  const index = Math.min(state.index, steps.length - 1);
  const step = steps[index];
  const mode = state.mode || defaultMode(step);
  const appliedMode = mode === "before" && step.before ? "before" : "after";
  const projected = project(step, appliedMode, state.selection, data);
  const description = describeStep(step, state.selection, data, names);
  const heroSeat = data.players.findIndex((player) => player.id === data.hero);
  const opponentSeat = 1 - heroSeat;
  const activeSeat = step.actor ? data.players.findIndex((player) => player.id === step.actor) : -1;
  const stateLabel = appliedMode === "before" ? "Stan przed krokiem" : "Stan po kroku";
  const evaluations = Object.fromEntries(
    ((data.evaluation && data.evaluation.decisions) || []).map((entry) => [entry.step_index, entry]),
  );

  app.innerHTML = `<div class="shell">` +
    `<header class="topbar"><div class="brand"><span class="brand-mark">花</span><div>` +
    `<strong>Hanamikoji Review</strong><span class="sub">podgląd partii z logu BGA</span></div></div>` +
    `<div class="topbar-info">Runda ${step.round} · krok ${index + 1} / ${steps.length}</div>` +
    `<div class="topbar-nav">${themeToggle()}` +
    `<button type="button" class="ghost" data-prev ${index === 0 ? "disabled" : ""}>← Poprzedni</button>` +
    `<button type="button" class="ghost" data-next ${index === steps.length - 1 ? "disabled" : ""}>Następny →</button></div></header>` +
    `<div class="layout"><main>` +
    `<section class="step-card"><div class="step-copy"><span class="eyebrow">Runda ${step.round} · ${esc(KIND_LABELS[step.kind] || step.kind)}</span>` +
    `<h1>${esc(description.title)}</h1><p class="step-detail">${esc(description.detail)}</p></div>` +
    `<div class="toggles"><div class="toggle-row"><span class="toggle-label">Widok</span>${renderViewToggle(data, names)}</div>` +
    `<div class="toggle-row"><span class="toggle-label">${stateLabel}</span><div class="segmented">` +
    `<button type="button" data-mode="before" class="${appliedMode === "before" ? "active" : ""}" ` +
    `${step.before ? "" : "disabled"}>Przed</button>` +
    `<button type="button" data-mode="after" class="${appliedMode === "after" ? "active" : ""}">Po</button></div></div></div></section>` +
    `<section class="table-scene">` +
    renderSeat(opponentSeat, projected, data, names, activeSeat === opponentSeat) +
    `<div class="table-middle">${pendingHtml(projected.pending, data, names)}` +
    renderBoard(projected, data, heroSeat, opponentSeat, names) + `</div>` +
    renderSeat(heroSeat, projected, data, names, activeSeat === heroSeat) +
    `</section>` + renderEvaluation(evaluations[step.index], data) +
    renderKnowledge(projected, state.selection, data, names) +
    `</main><aside class="sidebar"><h2>Kroki</h2><div class="step-list">${renderStepList(data, names)}</div></aside></div></div>`;
}

function go(index) {
  if (index < 0 || index >= state.data.steps.length) return;
  state.index = index;
  state.mode = null;
  render();
}

app.addEventListener("click", (event) => {
  const target = event.target.closest("button");
  if (!target || target.disabled) return;
  if (target.dataset.themeToggle !== undefined) toggleTheme();
  else if (target.dataset.prev !== undefined) go(state.index - 1);
  else if (target.dataset.next !== undefined) go(state.index + 1);
  else if (target.dataset.view !== undefined) {
    state.selection = target.dataset.view;
    render();
  } else if (target.dataset.mode !== undefined) {
    state.mode = target.dataset.mode;
    render();
  } else if (target.dataset.step !== undefined) {
    go(Number(target.dataset.step));
  }
});

document.addEventListener("keydown", (event) => {
  if (!state.data || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === "ArrowLeft") go(state.index - 1);
  if (event.key === "ArrowRight") go(state.index + 1);
});

fetch("/api/log").then((response) => {
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}).then((payload) => {
  state.data = payload;
  state.selection = payload.hero;
  state.index = 0;
  render();
}).catch((error) => {
  state.error = error.message;
  render();
});
