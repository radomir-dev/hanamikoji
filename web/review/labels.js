import { cardName } from "../components/cards.jsx";

export const KIND_LABELS = {
  round_start: "start rundy",
  draw: "dobranie",
  action: "akcja",
  response: "odpowiedź",
  score: "rozliczenie",
};

export function describeStep(step, selection, data, names) {
  const actor = names[step.actor] || "—";
  const knows = selection === "truth" || selection === step.actor;
  const name = (card) => cardName(card, data.cards);
  if (step.kind === "round_start") {
    return {
      title: `Start rundy ${step.round}`,
      detail: `${actor} zaczyna rundę i dobiera kartę. W logu jego ręka ma od razu 7 kart (nie wiadomo, która była dobraniem).`,
    };
  }
  if (step.kind === "draw") {
    const card = knows ? ` Dobiera ${name(step.card)}.` : " Karta jest znana tylko dobierającemu.";
    return { title: `Dobranie: ${actor}`, detail: `${actor} dobiera kartę.${card}` };
  }
  if (step.kind === "action") {
    const action = step.action;
    let text;
    if (action.action === "gift") {
      text = `Kompromis: ${action.cards.map(name).join(", ")}.`;
    } else if (action.action === "competition") {
      const groups = action.groups.map((group) => `[${group.map(name).join(", ")}]`).join(" albo ");
      text = `Podwójny Podarunek: ${groups}.`;
    } else if (action.action === "secret") {
      text = knows ? `Sekret: ${name(action.card)}.` : "Sekret: karta ukryta przed przeciwnikiem.";
    } else {
      text = knows
        ? `Eliminacja: ${action.cards.map(name).join(", ")}.`
        : "Eliminacja: 2 karty ukryte przed przeciwnikiem.";
    }
    return { title: `Akcja: ${actor}`, detail: `${actor} wykonuje akcję. ${text}` };
  }
  if (step.kind === "response") {
    const cards = step.chosen_cards.map(name).join(", ");
    return { title: `Odpowiedź: ${actor}`, detail: `${actor} odpowiada na ofertę i wybiera: ${cards}.` };
  }
  const secrets = step.revealed_secrets || [];
  const secretText = secrets.map((card, seat) => `${names[data.players[seat].id]}: ${name(card)}`).join("; ");
  return {
    title: "Ujawnienie sekretów i rozliczenie rundy",
    detail:
      `Sekrety: ${secretText}. Wynik: ${names[data.players[0].id]} ${step.after.truth.score[0]} pkt, ` +
      `${names[data.players[1].id]} ${step.after.truth.score[1]} pkt.`,
  };
}

export function stepLabel(step, data, names) {
  const actor = names[step.actor] ? ` · ${names[step.actor]}` : "";
  return `R${step.round} · ${KIND_LABELS[step.kind] || step.kind}${actor}`;
}
