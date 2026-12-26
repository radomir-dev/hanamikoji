import { CardFace, cardName } from "../components/cards.tsx";
import { countCards } from "./card-counts.ts";
import type { Card, PromptBodyProps } from "./types.ts";

const GIFT_TITLE = "Bot oferuje Kompromis - Co wybiera przeciwnik?";
const COMPETITION_TITLE = "Bot oferuje Podwójny Podarunek - co wybiera przeciwnik?";

const PickCard = ({ card, title, onPick }: { card: Card | null; title: string; onPick: () => void }) => (
  <button type="button" className="pick-card" title={title} onClick={onPick}>
    <CardFace card={card} />
  </button>
);

const PoolPick = ({ counts, title, onPick }: { counts: number[]; title: string; onPick: (card: Card) => void }) => (
  <div className="draw-grid">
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
  <button
    type="button"
    className="pick-card"
    title="Przyjmij tę grupę"
    onClick={() => {
      onPick(index);
    }}
  >
    <span className="offer-group decision-cards">
      {group.map((card, i) => (
        <CardFace key={i} card={card} />
      ))}
    </span>
  </button>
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
      <div className="offer-row">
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
