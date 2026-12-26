import { Fragment } from "react";

import { CardFace } from "../components/cards.tsx";
import type { CardInfo } from "../components/cards.tsx";
import type {
  CompetitionOffer as CompetitionOfferData,
  GiftOffer as GiftOfferData,
  PendingOffer as PendingOfferData,
  ReviewData,
} from "./types.ts";

interface OfferCardsProps {
  list: number[];
  cards: readonly CardInfo[];
  chosen?: number | null;
}

const OfferCards = ({ list, cards, chosen = null }: OfferCardsProps) => (
  <span className="offer-cards">
    {list
      .map((card, index) => ({ card, index }))
      .toSorted((a, b) => a.card - b.card)
      .map(({ card, index }) => (
        <span key={index} className={`offer-card${chosen === index ? " chosen" : ""}`}>
          <CardFace card={card} cards={cards} />
          {chosen === null ? null : (
            <span className={`offer-picked${chosen === index ? "" : " placeholder"}`}>wybrano</span>
          )}
        </span>
      ))}
  </span>
);

const GiftOffer = ({
  offerer,
  pending,
  data,
  choice,
}: {
  offerer: string;
  pending: GiftOfferData;
  data: ReviewData;
  choice: number | null;
}) => (
  <div className="pending-offer">
    <strong>{offerer} oferuje Kompromis</strong>
    <OfferCards list={pending.cards} cards={data.cards} chosen={choice} />
    {choice === null ? <span className="muted">Drugi gracz wybiera 1 kartę.</span> : null}
  </div>
);

interface CompetitionOfferProps {
  offerer: string;
  pending: CompetitionOfferData;
  data: ReviewData;
  choice: number | null;
}

const CompetitionOffer = ({ offerer, pending, data, choice }: CompetitionOfferProps) => (
  <div className="pending-offer">
    <strong>{offerer} oferuje Podwójny Podarunek</strong>
    <div className="offer-versus">
      {pending.groups.map((group, index) => (
        <Fragment key={index}>
          {index > 0 ? <span className="offer-albo">albo</span> : null}
          <span className={`offer-group${choice === index ? " chosen" : ""}`}>
            <OfferCards list={group} cards={data.cards} />
            {choice === null ? null : (
              <span className={`offer-picked${choice === index ? "" : " placeholder"}`}>wybrany zestaw</span>
            )}
          </span>
        </Fragment>
      ))}
    </div>
    {choice === null ? <span className="muted">Drugi gracz wybiera zestaw.</span> : null}
  </div>
);

export const PendingOffer = ({
  pending,
  data,
  names,
  choice = null,
}: {
  pending: PendingOfferData | null;
  data: ReviewData;
  names: Record<string, string>;
  choice?: number | null;
}) => {
  if (!pending) {
    return null;
  }
  const offererName = names[pending.offerer];
  const offerer = offererName === undefined || offererName === "" ? pending.offerer : offererName;
  const picked = choice !== null && Number.isInteger(choice) ? choice : null;
  if (pending.kind === "gift") {
    return <GiftOffer offerer={offerer} pending={pending} data={data} choice={picked} />;
  }
  return <CompetitionOffer offerer={offerer} pending={pending} data={data} choice={picked} />;
};
