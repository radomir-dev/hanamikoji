import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/use-t.ts";

import { ACTIONS, CardFace } from "../components/cards.tsx";
import { isActionName } from "./debugger-helpers.ts";
import type { ActionPayload, BotDecision, Card, Offer, PromptBodyProps } from "./types.ts";
import { PromptActions, PromptLead } from "./ui.tsx";

const CardRow = ({ cards }: { cards: (Card | null)[] }) => (
  <span className="inline-flex gap-2 max-md:gap-1 max-md:[--card-w:clamp(42px,min(15vw,11dvh),76px)]">
    {cards.map((card, index) => (
      <CardFace key={index} card={card} size="xl" />
    ))}
  </span>
);

const actionCards = (action: ActionPayload): (Card | null)[][] => {
  if (action.groups) {
    return action.groups;
  }
  if (action.cards) {
    return [action.cards];
  }
  return action.card === undefined ? [] : [[action.card]];
};

const ActionDecision = ({ action }: { action: ActionPayload }) => {
  const t = useT();
  const name = action.action ?? null;
  const label = isActionName(name) ? t(ACTIONS[name].labelKey) : name;
  return (
    <>
      <h2>{t("debugger.prompt.botPicked", { action: label ?? "" })}</h2>
      <div className="offer-row flex flex-wrap items-stretch gap-4 max-md:gap-x-8 max-md:gap-y-2">
        {actionCards(action).map((cards, index) => (
          <CardRow key={index} cards={cards} />
        ))}
      </div>
    </>
  );
};

const offerOptions = (offer: Offer): (Card | null)[][] =>
  offer.kind === "gift" ? offer.cards.map((card) => [card]) : offer.groups;

const ChoiceDecision = ({
  decision,
  offer,
}: {
  decision: Extract<BotDecision, { kind: "choice" }>;
  offer: Offer | null;
}) => {
  const t = useT();
  const options = offer === null ? [] : offerOptions(offer);
  const picked = options[decision.choice] ?? [];
  return (
    <>
      <h2>{t("debugger.prompt.botPickedColon")}</h2>
      {decision.forced ? <PromptLead>{t("debugger.prompt.allEquivalent")}</PromptLead> : null}
      <div className="offer-row flex flex-wrap items-stretch gap-4 max-md:gap-x-8 max-md:gap-y-2">
        <CardRow cards={picked} />
      </div>
    </>
  );
};

const AutoOfferDecision = ({ offer }: { offer: Offer | null }) => {
  const t = useT();
  if (offer === null) {
    return null;
  }
  const title = offer.kind === "gift" ? t("debugger.prompt.autoOfferGift") : t("debugger.prompt.autoOfferCompetition");
  return (
    <>
      <h2>{t("debugger.prompt.autoPicked", { title })}</h2>
      <PromptLead>{t("debugger.prompt.autoLead")}</PromptLead>
      <div className="offer-row flex flex-wrap items-stretch gap-4 max-md:gap-x-8 max-md:gap-y-2">
        {offerOptions(offer).map((cards, index) => (
          <CardRow key={index} cards={cards} />
        ))}
      </div>
    </>
  );
};

const DecisionBody = ({ decision, offer }: { decision: BotDecision; offer: Offer | null }) => {
  if (decision.kind === "action") {
    return <ActionDecision action={decision.action} />;
  }
  if (decision.kind === "auto_offer") {
    return <AutoOfferDecision offer={offer} />;
  }
  return <ChoiceDecision decision={decision} offer={offer} />;
};

const COUNTDOWN_SECONDS = 5;

const ContinueButton = ({ onContinue }: { onContinue: () => void }) => {
  const t = useT();
  const [left, setLeft] = useState(COUNTDOWN_SECONDS);
  useEffect(() => {
    if (left === 0) {
      onContinue();
    }
    const timer = setTimeout(() => {
      setLeft((value) => Math.max(0, value - 1));
    }, 1000);
    return () => {
      clearTimeout(timer);
    };
  }, [left]);
  return <Button onClick={onContinue}>{t("debugger.prompt.continue", { left })}</Button>;
};

export const BotDecisionPrompt = ({ session, handlers }: PromptBodyProps) => {
  const decision = session.bot_decision;
  if (decision === null) {
    return null;
  }
  return (
    <>
      <DecisionBody decision={decision} offer={session.pending} />
      <PromptActions>
        <ContinueButton key={session.state} onContinue={handlers.handleConfirmBotDecision} />
      </PromptActions>
    </>
  );
};
