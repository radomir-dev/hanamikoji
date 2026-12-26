import type { ReactNode } from "react";

import { CardFace, cardName } from "../components/cards.tsx";
import { countCards } from "./card-counts.ts";
import type { Card, PromptBodyProps } from "./types.ts";

const GIFT_TITLE = "Bot oferuje Kompromis - Co wybiera przeciwnik?";
const COMPETITION_TITLE = "Bot oferuje Podwójny Podarunek - co wybiera przeciwnik?";

const PickButton = ({ title, onPick, children }: { title: string; onPick: () => void; children: ReactNode }) => (
  <button
    type="button"
    className="block border-0 bg-transparent p-0 transition-transform hover:-translate-y-[3px]"
    title={title}
    onClick={onPick}
  >
    {children}
  </button>
);

const PickCard = ({ card, title, onPick }: { card: Card | null; title: string; onPick: () => void }) => (
  <PickButton title={title} onPick={onPick}>
    <CardFace card={card} size="xl" />
  </PickButton>
);

const PoolPick = ({ counts, title, onPick }: { counts: number[]; title: string; onPick: (card: Card) => void }) => (
  <div className="flex flex-wrap items-start gap-4 px-0.5 py-1">
    {counts.map((count, card) =>
      count > 0 ? (
        <PickCard
          key={card}
          card={card}
          title={`${title}: ${cardName(card)}`}
          onPick={() => {
            onPick(card);
          }}
        />
      ) : null
    )}
  </div>
);

export const DrawPrompt = ({ session, handlers }: PromptBodyProps) => (
  <>
    <h2>Dobierz kartę</h2>
    <PoolPick counts={countCards(session.hands.human)} title="Bot dobiera kartę" onPick={handlers.handleDrawCard} />
  </>
);

export const RevealPrompt = ({ session, handlers }: PromptBodyProps) => (
  <>
    <h2>Ujawnij Sekret przeciwnika</h2>
    <PoolPick counts={countCards(session.hands.human)} title="Ujawnij jako Sekret" onPick={handlers.handleRevealCard} />
  </>
);

const GroupPick = ({
  group,
  index,
  onPick,
}: {
  group: (Card | null)[];
  index: number;
  onPick: (i: number) => void;
}) => (
  <PickButton
    title="Przyjmij tę grupę"
    onPick={() => {
      onPick(index);
    }}
  >
    <span className="inline-flex gap-2">
      {group.map((card, i) => (
        <CardFace key={i} card={card} size="xl" />
      ))}
    </span>
  </PickButton>
);

export const OfferPrompt = ({ session, handlers }: PromptBodyProps) => {
  const { pending } = session;
  if (!pending) {
    return null;
  }
  const onPick = handlers.handlePickOffer;
  return (
    <>
      <h2>{pending.kind === "gift" ? GIFT_TITLE : COMPETITION_TITLE}</h2>
      <div className="offer-row flex flex-wrap items-stretch gap-4">
        {pending.kind === "gift"
          ? pending.cards.map((card, index) => (
              <PickCard
                key={index}
                card={card}
                title="Przyjmij tę kartę"
                onPick={() => {
                  onPick(index);
                }}
              />
            ))
          : pending.groups.map((group, index) => <GroupPick key={index} group={group} index={index} onPick={onPick} />)}
      </div>
    </>
  );
};
