import {
  KIND_LABELS, describeStep, esc, renderBoard, renderKnowledge, renderSeat, stepLabel,
} from "./ui.js";
import { renderEvaluation } from "./evaluation.js";
import { defaultMode, namesFor, pendingHtml, project } from "./model.js";
import { createUploader, renderUpload } from "./upload.js";

let app = null;
const state = {
  data: null, index: 0, selection: null, mode: null, error: "",
  uploadOpen: false, uploadFile: null, uploadText: "", uploadError: "", uploadBusy: false,
};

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

function renderViewToggle(data) {
  const options = data.players.map((player) => ({
    value: player.id, label: player.name,
  })).concat([{ value: "truth", label: "Pełna prawda" }]);
  return `<div class="segmented" role="group" aria-label="Widok wiedzy">` +
    options.map((option) => `<button type="button" data-view="${esc(option.value)}" ` +
      `class="${state.selection === option.value ? "active" : ""}" aria-pressed="${state.selection === option.value}">` +
      `${esc(option.label)}</button>`).join("") + `</div>`;
}

function renderTopbar(data, index) {
  const step = data.steps[index];
  return `<header class="topbar">` +
    `<div class="topbar-info">Runda ${step.round} · krok ${index + 1} / ${data.steps.length}</div>` +
    `<div class="topbar-nav">` +
    `<button type="button" class="ghost" data-upload-toggle>${state.uploadOpen ? "Ukryj wczytywanie" : "Wczytaj log"}</button>` +
    `<button type="button" class="ghost" data-prev ${index === 0 ? "disabled" : ""}>← Poprzedni</button>` +
    `<button type="button" class="ghost" data-next ${index === data.steps.length - 1 ? "disabled" : ""}>Następny →</button>` +
    `</div></header>`;
}

function renderReview(data) {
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
  const upload = state.uploadOpen ? `<div class="upload-drawer">${renderUpload(state)}</div>` : "";
  return `<div class="shell">` + renderTopbar(data, index) + upload +
    `<div class="layout"><main>` +
    `<section class="step-card"><div class="step-copy"><span class="eyebrow">Runda ${step.round} · ${esc(KIND_LABELS[step.kind] || step.kind)}</span>` +
    `<h1>${esc(description.title)}</h1><p class="step-detail">${esc(description.detail)}</p></div>` +
    `<div class="toggles"><div class="toggle-row"><span class="toggle-label">Widok</span>${renderViewToggle(data)}</div>` +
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

function render() {
  if (!app) return;
  if (!state.data) {
    const error = state.error ? `<p class="form-error" role="alert">${esc(state.error)}</p>` : "";
    app.innerHTML = `<div class="shell"><main class="upload-only">${error}${renderUpload(state)}</main></div>`;
    return;
  }
  app.innerHTML = renderReview(state.data);
}

function go(index) {
  if (!state.data || index < 0 || index >= state.data.steps.length) return;
  state.index = index;
  state.mode = null;
  render();
}

const uploader = createUploader(state, render);

function handleClick(event) {
  const target = event.target.closest("button");
  if (!target || target.disabled) return;
  if (target.dataset.uploadToggle !== undefined) {
    state.uploadOpen = !state.uploadOpen;
    state.uploadError = "";
    render();
  } else if (target.dataset.sendFile !== undefined) uploader.sendFile();
  else if (target.dataset.sendText !== undefined) uploader.sendText();
  else if (target.dataset.prev !== undefined) go(state.index - 1);
  else if (target.dataset.next !== undefined) go(state.index + 1);
  else if (target.dataset.view !== undefined) {
    state.selection = target.dataset.view;
    render();
  } else if (target.dataset.mode !== undefined) {
    state.mode = target.dataset.mode;
    render();
  } else if (target.dataset.step !== undefined) go(Number(target.dataset.step));
}

function handleChange(event) {
  if (!event.target.matches("[data-log-file]")) return;
  state.uploadFile = event.target.files && event.target.files[0] ? event.target.files[0] : null;
  state.uploadError = "";
  render();
}

function handleInput(event) {
  if (event.target.matches("[data-log-text]")) state.uploadText = event.target.value;
}

function handleKey(event) {
  if (!state.data || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === "ArrowLeft") go(state.index - 1);
  if (event.key === "ArrowRight") go(state.index + 1);
}

async function loadInitial() {
  try {
    const response = await fetch("/api/log");
    if (response.status === 404) {
      state.data = null;
      state.uploadOpen = true;
    } else {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      state.data = payload;
      state.selection = payload.hero;
      state.index = 0;
      state.mode = null;
    }
  } catch (error) {
    state.data = null;
    state.uploadOpen = true;
    state.error = `Nie udało się pobrać logu: ${error.message}`;
  }
  render();
}

export async function mount(root) {
  app = root;
  Object.assign(state, {
    data: null, index: 0, selection: null, mode: null, error: "",
    uploadOpen: false, uploadFile: null, uploadText: "", uploadError: "", uploadBusy: false,
  });
  app.innerHTML = `<div class="loading">Ładowanie…</div>`;
  app.addEventListener("click", handleClick);
  app.addEventListener("change", handleChange);
  app.addEventListener("input", handleInput);
  document.addEventListener("keydown", handleKey);
  await loadInitial();
  return () => {
    app.removeEventListener("click", handleClick);
    app.removeEventListener("change", handleChange);
    app.removeEventListener("input", handleInput);
    document.removeEventListener("keydown", handleKey);
    app = null;
  };
}
