import { Button } from "@/components/ui/button";

import { ACTIONS, CardFace } from "../components/cards.tsx";
import { isActionName } from "./debugger-helpers.ts";
import type { ActionPayload, BotDecision, Card, Offer, PromptBodyProps } from "./types.ts";

const CardRow = ({ cards }: { cards: (Card | null)[] }) => (
  <span className="offer-group">
    {cards.map((card, index) => (
      <CardFace key={index} card={card} tiny />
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
      <div className="offer-row">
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
      <h2>Bot wybiera z oferty</h2>
      {decision.forced ? (
        <p className="prompt-lead">Wszystkie opcje są równoważne, więc wybór jest oczywisty.</p>
      ) : null}
      <div className="offer-row">
        <CardRow cards={picked} />
      </div>
    </>
  );
};

export const BotDecisionPrompt = ({ session, handlers }: PromptBodyProps) => {
  const decision = session.bot_decision;
  if (decision === null) {
    return null;
  }
  return (
    <>
      {decision.kind === "action" ? (
        <ActionDecision action={decision.action} />
      ) : (
        <ChoiceDecision decision={decision} offer={session.pending} />
      )}
      <div className="prompt-actions">
        <Button disabled={!session.can_undo} variant="outline" onClick={handlers.handleUndo}>
          Cofnij
        </Button>
        <Button onClick={handlers.handleConfirmBotDecision}>Dalej</Button>
      </div>
    </>
  );
};
