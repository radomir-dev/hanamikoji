import { CardFace, cardName } from "../components/cards.tsx";
import { countCards } from "./card-counts.ts";
import { PoolCard } from "./prompt-shared.tsx";
import type { Card, PromptBodyProps, PromptProps } from "./types.ts";

const GIFT_TITLE = "Bot oferuje Kompromis - Co wybiera przeciwnik?";
const COMPETITION_TITLE = "Bot oferuje Podwójny Podarunek - co wybiera przeciwnik?";

const DrawCard = ({
  card,
  count,
  picked,
  onDrawCard,
}: {
  card: Card;
  count: number;
  picked: number | null;
  onDrawCard: (card: Card) => void;
}) => {
  if (count === 0) {
    return null;
  }
  const selected = picked === card;
  return (
    <button
      type="button"
      className={`draw-card${selected ? " selected" : ""}`}
      aria-pressed={selected}
      title={`Bot dobiera kartę: ${cardName(card)}`}
      onClick={() => {
        onDrawCard(card);
      }}
    >
      <CardFace card={card} />
    </button>
  );
};

const pickDraw = (choice: number | null, counts: number[]): number | null => {
  if (choice === null) {
    return null;
  }
  return Number.isInteger(choice) && (counts[choice] ?? 0) > 0 ? choice : null;
};

export const DrawPrompt = ({ session, ui, handlers }: PromptProps) => {
  const counts = countCards(session.hands.human);
  const picked = pickDraw(ui.drawChoice, counts);
  return (
    <>
      <h2>Dobierz kartę</h2>
      <div className="draw-grid">
        {counts.map((count, card) => (
          <DrawCard key={card} card={card} count={count} picked={picked} onDrawCard={handlers.handleDrawCard} />
        ))}
      </div>
      <div className="prompt-actions">
        <button type="button" className="primary" disabled={picked === null} onClick={handlers.handleConfirmDraw}>
          Zatwierdź
        </button>
      </div>
    </>
  );
};

export const RevealPrompt = ({ session, handlers }: PromptBodyProps) => {
  const counts = countCards(session.hands.human);
  return (
    <>
      <h2>Ujawnij Sekret przeciwnika</h2>
      <p className="prompt-lead">
        Sekret był zagrany jako zakryta karta. Wybierz kartę z pozostałej puli, która była ukryta — bot podejmował
        decyzje, nie znając jej.
      </p>
      <div className="pool-grid">
        {counts.map((count, card) =>
          count > 0 ? (
            <PoolCard
              key={card}
              card={card}
              badge={`×${count}`}
              title={`Ujawnij jako Sekret: ${cardName(card)}`}
              onClick={() => {
                handlers.handleRevealCard(card);
              }}
            />
          ) : null
        )}
      </div>
    </>
  );
};

const OfferCardButton = ({
  card,
  index,
  choice,
  onPick,
}: {
  card: Card | null;
  index: number;
  choice: number | null;
  onPick: (index: number) => void;
}) => (
  <button
    type="button"
    className={`offer-button${index === choice ? " selected" : ""}`}
    aria-pressed={index === choice}
    title="Przyjmij tę kartę"
    onClick={() => {
      onPick(index);
    }}
  >
    <CardFace card={card} />
    <span>Wybierz</span>
  </button>
);

const OfferGroupButton = ({
  group,
  index,
  choice,
  onPick,
}: {
  group: (Card | null)[];
  index: number;
  choice: number | null;
  onPick: (index: number) => void;
}) => (
  <button
    type="button"
    className={`offer-button group-offer${index === choice ? " selected" : ""}`}
    aria-pressed={index === choice}
    title="Przyjmij tę grupę"
    onClick={() => {
      onPick(index);
    }}
  >
    <span className="offer-group">
      {group.map((card, i) => (
        <CardFace key={i} card={card} tiny />
      ))}
    </span>
    <span>Grupa {index === 0 ? "A" : "B"}</span>
  </button>
);

export const OfferPrompt = ({ session, ui, handlers }: PromptProps) => {
  const { pending } = session;
  if (!pending) {
    return null;
  }
  const choice = ui.offerChoice !== null && Number.isInteger(ui.offerChoice) ? ui.offerChoice : null;
  const title = pending.kind === "gift" ? GIFT_TITLE : COMPETITION_TITLE;
  const onPick = handlers.handlePickOffer;
  return (
    <>
      <h2>{title}</h2>
      <div className="offer-row">
        {pending.kind === "gift"
          ? pending.cards.map((card, index) => (
              <OfferCardButton key={index} card={card} index={index} choice={choice} onPick={onPick} />
            ))
          : pending.groups.map((group, index) => (
              <OfferGroupButton key={index} group={group} index={index} choice={choice} onPick={onPick} />
            ))}
      </div>
      <div className="prompt-actions">
        <button type="button" className="primary" disabled={choice === null} onClick={handlers.handleConfirmOffer}>
          Zatwierdź
        </button>
      </div>
    </>
  );
};
