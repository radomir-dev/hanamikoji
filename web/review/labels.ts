import type { MessageKey } from "@/lib/i18n/messages-en.ts";
import type { Translate, Vars } from "@/lib/i18n/use-t.ts";

import { cardName } from "../components/cards.tsx";
import { OPEN_VIEW } from "./model.ts";
import type { GameAction, ReviewData, ScoreStep, Selection, Step, StepDescription } from "./types.ts";

export const KIND_LABELS: Record<Step["kind"], MessageKey> = {
  round_start: "review.kind.round_start",
  draw: "review.kind.draw",
  action: "review.kind.action",
  response: "review.kind.response",
  score: "review.kind.score",
};

type CardNamer = (card: number | null) => string;

const cardList = (cards: number[], name: CardNamer): string => cards.map(name).join(", ");

const actionText = (action: GameAction, knows: boolean, name: CardNamer, t: Translate): string => {
  if (action.action === "gift") {
    return t("review.action.gift", { cards: cardList(action.cards, name) });
  }
  if (action.action === "competition") {
    const groups = action.groups.map((group) => `[${cardList(group, name)}]`).join(t("review.action.join"));
    return t("review.action.competition", { groups });
  }
  if (action.action === "secret") {
    return knows ? t("review.action.secretKnown", { card: name(action.card) }) : t("review.action.secretHidden");
  }
  return knows
    ? t("review.action.tradeKnown", { cards: cardList(action.cards, name) })
    : t("review.action.tradeHidden");
};

const scoreStep = (step: ScoreStep, data: ReviewData, names: Record<string, string>, t: Translate): StepDescription => {
  const secrets = step.revealed_secrets ?? [];
  const secretText = secrets
    .map((card, seat) => {
      const player = data.players[seat];
      const label = player ? names[player.id] : undefined;
      return `${label}: ${cardName(t, card)}`;
    })
    .join("; ");
  return {
    title: t("review.score.title"),
    detail: t("review.score.detail", {
      secrets: secretText,
      p0: names[data.players[0].id] ?? "",
      s0: step.after.truth.score[0],
      p1: names[data.players[1].id] ?? "",
      s1: step.after.truth.score[1],
    }),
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

const makeStep = (titleKey: MessageKey, detailKey: MessageKey, vars: Vars, t: Translate): StepDescription => ({
  title: t(titleKey, vars),
  detail: t(detailKey, vars),
});

interface DescribeArgs {
  step: Step;
  selection: Selection;
  data: ReviewData;
  names: Record<string, string>;
  t: Translate;
}

export const describeStep = ({ step, selection, data, names, t }: DescribeArgs): StepDescription => {
  const actor = actorLabel(step, names);
  const knows = selection === step.actor || selection === OPEN_VIEW;
  const name: CardNamer = (card) => cardName(t, card);
  const vars = { actor, round: step.round };
  if (step.kind === "round_start") {
    return makeStep("review.step.roundStart.title", "review.step.roundStart.detail", vars, t);
  }
  if (step.kind === "draw") {
    const card = knows ? t("review.step.draw.known", { card: name(step.card) }) : t("review.step.draw.hidden");
    return makeStep("review.step.draw.title", "review.step.draw.detail", { ...vars, card }, t);
  }
  if (step.kind === "action") {
    return makeStep(
      "review.step.action.title",
      "review.step.action.detail",
      { ...vars, action: actionText(step.action, knows, name, t) },
      t
    );
  }
  if (step.kind === "response") {
    return makeStep(
      "review.step.response.title",
      "review.step.response.detail",
      { ...vars, cards: cardList(step.chosen_cards, name) },
      t
    );
  }
  return scoreStep(step, data, names, t);
};

export const stepLabel = (step: Step, names: Record<string, string>, t: Translate): string => {
  const actorName = actorNameFor(step, names);
  const actor = actorName !== undefined && actorName !== "" ? ` · ${actorName}` : "";
  const kindKey = KIND_LABELS[step.kind];
  return t("review.step.label", { round: step.round, kind: kindKey === undefined ? step.kind : t(kindKey), actor });
};
