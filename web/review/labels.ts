import { cardName } from "../components/cards.tsx";

export const KIND_LABELS = {
  round_start: "start rundy",
  draw: "dobranie",
  action: "akcja",
  response: "odpowiedź",
  score: "rozliczenie",
};

const cardList = (cards, name) => cards.map(name).join(", ");

const actionText = (action, knows, name) => {
  if (action.action === "gift") {
    return `Kompromis: ${cardList(action.cards, name)}.`;
  }
  if (action.action === "competition") {
    const groups = action.groups.map((group) => `[${cardList(group, name)}]`).join(" albo ");
    return `Podwójny Podarunek: ${groups}.`;
  }
  if (action.action === "secret") {
    return knows ? `Sekret: ${name(action.card)}.` : "Sekret: karta ukryta przed przeciwnikiem.";
  }
  return knows ? `Eliminacja: ${cardList(action.cards, name)}.` : "Eliminacja: 2 karty ukryte przed przeciwnikiem.";
};

const scoreStep = (step, data, names, name) => {
  const secrets = step.revealed_secrets || [];
  const secretText = secrets.map((card, seat) => `${names[data.players[seat].id]}: ${name(card)}`).join("; ");
  return {
    title: "Ujawnienie sekretów i rozliczenie rundy",
    detail:
      `Sekrety: ${secretText}. Wynik: ${names[data.players[0].id]} ${step.after.truth.score[0]} pkt, ` +
      `${names[data.players[1].id]} ${step.after.truth.score[1]} pkt.`,
  };
};

export const describeStep = (step, selection, data, names) => {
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
    return { title: `Akcja: ${actor}`, detail: `${actor} wykonuje akcję. ${actionText(step.action, knows, name)}` };
  }
  if (step.kind === "response") {
    const cards = cardList(step.chosen_cards, name);
    return { title: `Odpowiedź: ${actor}`, detail: `${actor} odpowiada na ofertę i wybiera: ${cards}.` };
  }
  return scoreStep(step, data, names, name);
};

export const stepLabel = (step, data, names) => {
  const actor = names[step.actor] ? ` · ${names[step.actor]}` : "";
  return `R${step.round} · ${KIND_LABELS[step.kind] || step.kind}${actor}`;
};
