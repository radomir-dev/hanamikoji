import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

import { ACTIONS, CardFace } from "../components/cards.tsx";
import { isActionName } from "./debugger-helpers.ts";
import type { ActionPayload, BotDecision, Card, Offer, PromptBodyProps } from "./types.ts";
import { PromptActions, PromptLead } from "./ui.tsx";

const CardRow = ({ cards }: { cards: (Card | null)[] }) => (
  <span className="inline-flex gap-2">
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
  const name = action.action ?? null;
  const label = isActionName(name) ? ACTIONS[name].label : name;
  return (
    <>
      <h2>Bot wybrał: {label}</h2>
      <div className="offer-row flex flex-wrap items-stretch gap-4">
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
  const options = offer === null ? [] : offerOptions(offer);
  const picked = options[decision.choice] ?? [];
  return (
    <>
      <h2>Bot wybrał:</h2>
      {decision.forced ? <PromptLead>Wszystkie opcje są równoważne, więc wybór jest oczywisty.</PromptLead> : null}
      <div className="offer-row flex flex-wrap items-stretch gap-4">
        <CardRow cards={picked} />
      </div>
    </>
  );
};

const AutoOfferDecision = ({ offer }: { offer: Offer | null }) => {
  if (offer === null) {
    return null;
  }
  const title = offer.kind === "gift" ? "Kompromis z takich samych kart" : "Podwójny Podarunek z identycznych grup";
  return (
    <>
      <h2>Bot wybrał {title}</h2>
      <PromptLead>Wszystkie opcje są takie same, więc przeciwnik wybrał automatycznie.</PromptLead>
      <div className="offer-row flex flex-wrap items-stretch gap-4">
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
  return <Button onClick={onContinue}>Dalej ({left})</Button>;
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
