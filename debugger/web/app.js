import { renderGame } from "./game.js";
import { renderSetupForm } from "./setup.js";
import { ACTIONS, ACTION_ORDER, CARD_COUNTS, themeToggle } from "./ui.js";
const THEME_KEY = "hanamikoji-theme";
const app = document.getElementById("app");
function toggleTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem(THEME_KEY, next); } catch { /* storage unavailable */ }
}
const state = {
  bots: [], session: null, setupBot: "", setupFirst: 0, setupHand: [],
  selectedAction: null, selectedCards: [], offerChoice: null, drawChoice: null, busy: false, busyText: "",
  formError: "", actionError: "", expandedLog: null,
};
async function api(path, { method = "GET", body } = {}) {
  const hasBody = body !== undefined;
  const response = await fetch(path, {
    method,
    headers: hasBody ? { "Content-Type": "application/json" } : {},
    body: hasBody ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = await response.json(); } catch { throw new Error(`Nieprawidłowa odpowiedź serwera (${response.status})`); }
  if (!response.ok) throw new Error(data.error || `Błąd serwera (${response.status})`);
  return data;
}
function enterSession(session, previous) {
  const prevPhase = previous ? previous.phase : null;
  state.session = session;
  if (!session) return;
  if (session.phase === "setup" && prevPhase !== "setup") {
    state.setupHand = [];
    state.formError = "";
  }
  if (session.phase !== "human_action") {
    state.selectedAction = null;
    state.selectedCards = [];
  } else if (prevPhase !== "human_action" || !session.available_actions.includes(state.selectedAction)) {
    state.selectedAction = ACTION_ORDER.find((name) => session.available_actions.includes(name)) || null;
    state.selectedCards = [];
  }
  if (session.phase !== "human_choice" || prevPhase !== "human_choice") state.offerChoice = null;
  if (session.phase !== "bot_draw" || prevPhase !== "bot_draw") state.drawChoice = null;
}
function render() {
  if (state.session) {
    app.innerHTML = renderGame(state.session, state);
    return;
  }
  app.innerHTML = `<div class="setup-shell">` +
    `<header class="setup-brand"><span class="brand-mark">花</span><div><strong>Hanamikoji Debugger</strong>` +
    `<span class="sub">poznawaj boty, sterując każdą kartą</span></div>${themeToggle()}</header>` +
    renderSetupForm(state, false) + `</div>`;
}
function resetLocal() {
  Object.assign(state, {
    session: null, selectedAction: null, selectedCards: [], offerChoice: null, drawChoice: null, expandedLog: null,
    formError: "", actionError: "", busy: false, busyText: "",
  });
}
async function submitSetup(path, body, previous, busyText, clearHand) {
  state.busy = true;
  state.busyText = busyText;
  state.formError = "";
  render();
  try {
    const data = await api(path, { method: "POST", body });
    state.busy = false;
    state.busyText = "";
    if (clearHand) state.setupHand = [];
    enterSession(data.session, previous);
  } catch (error) {
    state.busy = false;
    state.busyText = "";
    state.formError = error.message;
  }
  render();
}
function startNewGame() {
  if (state.busy) return;
  if (state.setupHand.length !== 6 || !state.setupBot) {
    state.formError = "Wybierz bota i dokładnie 6 kart."; render(); return;
  }
  submitSetup("/api/session", {
    bot: state.setupBot, hand: state.setupHand, first_player: state.setupFirst,
  }, null, "Uruchamiam bota…", true);
}
function submitRoundHand() {
  if (!state.busy) submitSetup("/api/session/hand", { cards: state.setupHand }, state.session, "Zaczynam rundę…", false);
}
async function runCommand(name, body, busyText, resetSelection = false) {
  if (state.busy || !state.session) return;
  const previous = state.session;
  state.busy = true;
  state.busyText = busyText;
  state.actionError = "";
  render();
  try {
    const data = await api(`/api/session/${name}`, { method: "POST", body });
    state.busy = false;
    state.busyText = "";
    enterSession(data.session, resetSelection ? null : previous);
  } catch (error) {
    state.busy = false;
    state.busyText = "";
    state.actionError = error.message;
  }
  render();
}
function submitAction() {
  const session = state.session, name = state.selectedAction, cards = state.selectedCards;
  const hidden = (name === "secret" || name === "trade_off") && cards.length === 0;
  if (!session || session.phase !== "human_action" || !name) return;
  if (!hidden && cards.length !== ACTIONS[name].needs) return;
  let action;
  if (hidden) action = { action: name };
  else if (name === "secret") action = { action: "secret", card: cards[0] };
  else if (name === "competition") action = { action: "competition", groups: [cards.slice(0, 2), cards.slice(2, 4)] };
  else action = { action: name, cards: cards.slice() };
  runCommand("action", { action }, name === "secret" || name === "trade_off" ? "Wykonuję akcję…" : "Bot odpowiada na ofertę…");
}
function addCard(card) {
  const session = state.session;
  if (!session || session.phase !== "human_action" || !state.selectedAction) return;
  const inPool = session.hands.human.filter((c) => c === card).length;
  const picked = state.selectedCards.filter((c) => c === card).length;
  if (state.selectedCards.length >= ACTIONS[state.selectedAction].needs || picked >= inPool) return;
  state.selectedCards.push(card);
  state.actionError = "";
  render();
}
function addHandCard(card) {
  if (state.setupHand.length >= 6) return;
  const chosen = state.setupHand.filter((c) => c === card).length;
  if (chosen >= CARD_COUNTS[card]) return;
  state.setupHand.push(card);
  state.formError = "";
  render();
}
async function newGame() {
  if (state.busy) return;
  const phase = state.session && state.session.phase;
  if (["bot_draw", "bot_action", "human_action", "human_choice", "reveal_secret"].includes(phase) &&
      !window.confirm("Porzucić trwającą partię i ustawić nową?")) return;
  state.busy = true;
  render();
  try {
    await api("/api/session", { method: "DELETE" });
  } catch {
    // the local form still lets the user start over if the server is gone
  }
  resetLocal();
  state.setupHand = [];
  state.setupFirst = 0;
  render();
}
document.addEventListener("click", (event) => {
  const target = event.target.closest("[data-add-hand],[data-remove-hand],[data-start-game],[data-pick-action]," +
    "[data-add-card],[data-remove-selected],[data-clear-selection],[data-submit-action],[data-draw-card],[data-confirm-draw],[data-calculate-bot]," +
    "[data-pick-offer],[data-confirm-offer],[data-reveal-card],[data-undo],[data-toggle-log],[data-new-game],[data-theme-toggle]");
  if (!target || target.disabled) return;
  const data = target.dataset, session = state.session;
  if (data.themeToggle !== undefined) { toggleTheme(); return; }
  if (state.busy && data.toggleLog === undefined) return;
  if (data.addHand !== undefined) addHandCard(Number(data.addHand));
  else if (data.removeHand !== undefined) { state.setupHand.splice(Number(data.removeHand), 1); state.formError = ""; render(); }
  else if (data.startGame !== undefined) session ? submitRoundHand() : startNewGame();
  else if (data.pickAction !== undefined) {
    if (!session || session.phase !== "human_action" || !session.available_actions.includes(data.pickAction)) return;
    state.selectedAction = data.pickAction;
    state.selectedCards = [];
    state.actionError = "";
    render();
  } else if (data.addCard !== undefined) addCard(Number(data.addCard));
  else if (data.removeSelected !== undefined) { state.selectedCards.splice(Number(data.removeSelected), 1); render(); }
  else if (data.clearSelection !== undefined) { state.selectedCards = []; render(); }
  else if (data.submitAction !== undefined) submitAction();
  else if (data.drawCard !== undefined && session && session.phase === "bot_draw") {
    state.drawChoice = Number(data.drawCard);
    state.actionError = "";
    render();
  } else if (data.confirmDraw !== undefined && session && session.phase === "bot_draw" &&
    session.hands.human.includes(state.drawChoice)) {
    runCommand("draw", { card: state.drawChoice }, "Dobieram kartę…");
  } else if (data.calculateBot !== undefined && session && session.phase === "bot_action") runCommand("calculate", {}, "Bot liczy ruch…");
  else if (data.pickOffer !== undefined && session && session.phase === "human_choice") {
    state.offerChoice = Number(data.pickOffer);
    state.actionError = "";
    render();
  } else if (data.confirmOffer !== undefined && session && session.phase === "human_choice" && state.offerChoice !== null) {
    runCommand("choice", { choice: state.offerChoice }, "Przetwarzam ofertę…");
  }
  else if (data.revealCard !== undefined && session && session.phase === "reveal_secret") runCommand("reveal", { card: Number(data.revealCard) }, "Rozliczam rundę…");
  else if (data.undo !== undefined) runCommand("undo", {}, "Cofam ostatni krok…", true);
  else if (data.toggleLog !== undefined) {
    const id = Number(data.toggleLog);
    state.expandedLog = state.expandedLog === id ? null : id;
    render();
  } else if (data.newGame !== undefined) newGame();
});
document.addEventListener("change", (event) => {
  const target = event.target;
  if (target.matches("[data-setup-bot]")) state.setupBot = target.value;
  else if (target.matches("[data-setup-first]")) state.setupFirst = Number(target.value);
  else return;
  render();
});
async function init() {
  try {
    const [botsData, sessionData] = await Promise.all([api("/api/bots"), api("/api/session")]);
    state.bots = botsData.bots;
    const names = state.bots.map((bot) => bot.name);
    state.setupBot = names.includes("buaa_montecarlo") ? "buaa_montecarlo" : (names[0] || "");
    enterSession(sessionData.session, null);
  } catch (error) {
    app.innerHTML = `<div class="fatal-error"><h1>Nie można połączyć się z serwerem</h1><p>${error.message}</p></div>`;
    return;
  }
  render();
}
init();
