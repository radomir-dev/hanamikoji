import { CardFace, cardName } from "../components/cards.jsx";
import { countCards } from "./cardCounts.js";
import { PoolCard } from "./PromptShared.jsx";

const GIFT_TITLE = "Bot oferuje Kompromis - Co wybiera przeciwnik?";
const COMPETITION_TITLE = "Bot oferuje Podwójny Podarunek - co wybiera przeciwnik?";

function DrawCard({ card, count, picked, onDrawCard }) {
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
      onClick={() => onDrawCard(card)}
    >
      <CardFace card={card} />
    </button>
  );
}

export function DrawPrompt({ session, ui, handlers }) {
  const counts = countCards(session.hands.human);
  const picked = Number.isInteger(ui.drawChoice) && counts[ui.drawChoice] > 0 ? ui.drawChoice : null;
  return (
    <>
      <h2>Dobierz kartę</h2>
      <div className="draw-grid">
        {counts.map((count, card) => (
          <DrawCard key={card} card={card} count={count} picked={picked} onDrawCard={handlers.onDrawCard} />
        ))}
      </div>
      <div className="prompt-actions">
        <button type="button" className="primary" disabled={picked === null} onClick={handlers.onConfirmDraw}>
          Zatwierdź
        </button>
      </div>
    </>
  );
}

export function RevealPrompt({ session, handlers }) {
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
              onClick={() => handlers.onRevealCard(card)}
            />
          ) : null
        )}
      </div>
    </>
  );
}

function OfferCardButton({ card, index, choice, onPick }) {
  return (
    <button
      type="button"
      className={`offer-button${index === choice ? " selected" : ""}`}
      aria-pressed={index === choice}
      title="Przyjmij tę kartę"
      onClick={() => onPick(index)}
    >
      <CardFace card={card} />
      <span>Wybierz</span>
    </button>
  );
}

function OfferGroupButton({ group, index, choice, onPick }) {
  return (
    <button
      type="button"
      className={`offer-button group-offer${index === choice ? " selected" : ""}`}
      aria-pressed={index === choice}
      title="Przyjmij tę grupę"
      onClick={() => onPick(index)}
    >
      <span className="offer-group">
        {group.map((card, i) => (
          <CardFace key={i} card={card} tiny />
        ))}
      </span>
      <span>Grupa {index === 0 ? "A" : "B"}</span>
    </button>
  );
}

export function OfferPrompt({ session, ui, handlers }) {
  const { pending } = session;
  const choice = Number.isInteger(ui.offerChoice) ? ui.offerChoice : null;
  const isGift = pending.kind === "gift";
  const title = isGift ? GIFT_TITLE : COMPETITION_TITLE;
  return (
    <>
      <h2>{title}</h2>
      <div className="offer-row">
        {isGift
          ? pending.cards.map((card, index) => (
              <OfferCardButton key={index} card={card} index={index} choice={choice} onPick={handlers.onPickOffer} />
            ))
          : pending.groups.map((group, index) => (
              <OfferGroupButton key={index} group={group} index={index} choice={choice} onPick={handlers.onPickOffer} />
            ))}
      </div>
      <div className="prompt-actions">
        <button type="button" className="primary" disabled={choice === null} onClick={handlers.onConfirmOffer}>
          Zatwierdź
        </button>
      </div>
    </>
  );
}
