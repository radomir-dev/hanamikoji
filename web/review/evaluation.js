import { cardName, esc } from "./ui.js";

const VERDICTS = {
  best: "najlepszy z legalnych",
  neutral: "niepewny — nie odróżnialny od najlepszego",
  worse: "oddalił od zwycięstwa",
};

function actionLabel(action, data) {
  const cards = data.cards;
  if (action.action === "secret") return `Sekret: ${cardName(action.card, cards)}`;
  if (action.action === "trade_off") {
    return `Eliminacja: ${action.cards.map((card) => cardName(card, cards)).join(", ")}`;
  }
  if (action.action === "gift") {
    return `Kompromis: ${action.cards.map((card) => cardName(card, cards)).join(", ")}`;
  }
  const groups = action.groups.map((group) =>
    `[${group.map((card) => cardName(card, cards)).join(", ")}]`).join(" albo ");
  return `Podwójny Podarunek: ${groups}`;
}

function moveLabel(move, data) {
  if (move.action) return actionLabel(move.action, data);
  const cards = (move.cards || []).map((card) => cardName(card, data.cards)).join(", ");
  return `wybór ${Number(move.choice) + 1}: ${cards}`;
}

function percent(value) {
  return `${(Number(value) * 100).toFixed(1)}%`;
}

function signed(value) {
  const number = Number(value);
  return `${number > 0 ? "+" : ""}${number.toFixed(1)} p.p.`;
}

export function renderEvaluation(decision, data) {
  if (!decision) return "";
  const verdict = VERDICTS[decision.verdict] || decision.verdict;
  const top = (decision.top || []).slice(0, 5).map((entry) =>
    `<li><span>${esc(moveLabel(entry.move, data))}</span><strong>${percent(entry.win_probability)}</strong></li>`).join("");
  return `<section class="evaluation verdict-${esc(decision.verdict)}">` +
    `<div class="eval-head"><div><span class="eyebrow">Ewaluator · krok ${decision.step_index}</span>` +
    `<h2>Ocena ruchu</h2></div><span class="verdict-badge">${esc(verdict)}</span></div>` +
    `<div class="eval-stats">` +
    `<div><span class="eval-label">Ruch faktyczny</span><strong>${percent(decision.actual_win_probability)}</strong>` +
    `<span class="eval-move">${esc(moveLabel(decision.actual_move, data))}</span></div>` +
    `<div><span class="eval-label">Najlepszy znaleziony</span><strong>${percent(decision.best_win_probability)}</strong>` +
    `<span class="eval-move">${esc(moveLabel(decision.best_move, data))}</span></div>` +
    `<div><span class="eval-label">Różnica</span><strong>${signed(decision.delta_pp)}</strong>` +
    `<span class="eval-move">±${Number(decision.paired_stderr_pp).toFixed(1)} p.p. (błąd pary)</span></div>` +
    `</div>` +
    `<details class="eval-top"><summary>Pozostałe najlepsze ruchy i szczegóły</summary>` +
    `<ul>${top}</ul><p class="muted">Średnia z legalnych ruchów: ${percent(decision.average_win_probability)} ` +
    `(faktyczny ${signed(decision.vs_average_pp)}). Monte Carlo: ${decision.samples} światów × ` +
    `${decision.rollouts} losowych rozegrań, ${decision.candidates} legalnych ruchów. ` +
    `To szacunek, nie dowód gwarantowanej wygranej.</p></details></section>`;
}
