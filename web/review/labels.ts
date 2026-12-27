import { cardName } from "../components/cards.tsx";
import { OPEN_VIEW } from "./model.ts";
import type { GameAction, ReviewData, ScoreStep, Selection, Step, StepDescription } from "./types.ts";

export const KIND_LABELS: Record<Step["kind"], string> = {
  round_start: "start rundy",
  draw: "dobranie",
  action: "akcja",
  response: "odpowiedź",
  score: "rozliczenie",
};

type CardNamer = (card: number | null) => string;

const cardList = (cards: number[], name: CardNamer): string => cards.map(name).join(", ");

const actionText = (action: GameAction, knows: boolean, name: CardNamer): string => {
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

const scoreStep = (
  step: ScoreStep,
  data: ReviewData,
  names: Record<string, string>,
  name: CardNamer
): StepDescription => {
  const secrets = step.revealed_secrets ?? [];
  const secretText = secrets
    .map((card, seat) => {
      const player = data.players[seat];
      const label = player ? names[player.id] : undefined;
      return `${label}: ${name(card)}`;
    })
    .join("; ");
  return {
    title: "Ujawnienie sekretów i rozliczenie rundy",
    detail:
      `Sekrety: ${secretText}. Wynik: ${names[data.players[0].id]} ${step.after.truth.score[0]} pkt, ` +
      `${names[data.players[1].id]} ${step.after.truth.score[1]} pkt.`,
  };
};

const actorNameFor = (step: Step, names: Record<string, string>): string | undefined => {
  if (step.actor === null || step.actor === "") {
    return undefined;
  }
  return names[step.actor];
};

const actorLabel = (step: Step, names: Record<string, string>): string => {
  const actorName = actorNameFor(step, names);
  return actorName === undefined || actorName === "" ? "—" : actorName;
};

export const describeStep = (
  step: Step,
  selection: Selection,
  data: ReviewData,
  names: Record<string, string>
): StepDescription => {
  const actor = actorLabel(step, names);
  const knows = selection === step.actor || selection === OPEN_VIEW;
  const name: CardNamer = (card) => cardName(card, data.cards);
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

export const stepLabel = (step: Step, names: Record<string, string>): string => {
  const actorName = actorNameFor(step, names);
  const actor = actorName !== undefined && actorName !== "" ? ` · ${actorName}` : "";
  return `R${step.round} · ${KIND_LABELS[step.kind] || step.kind}${actor}`;
};
