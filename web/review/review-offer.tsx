import { CardFace } from "../components/cards.tsx";
import type { CardInfo } from "../components/cards.tsx";
import type {
  CompetitionOffer as CompetitionOfferData,
  GiftOffer as GiftOfferData,
  PendingOffer as PendingOfferData,
  ReviewData,
} from "./types.ts";

const OfferCards = ({ list, cards }: { list: number[]; cards: readonly CardInfo[] }) => (
  <span className="card-stack">
    {[...list]
      .toSorted((a, b) => a - b)
      .map((card, index) => (
        <CardFace key={index} card={card} cards={cards} />
      ))}
  </span>
);

const GiftOffer = ({ offerer, pending, data }: { offerer: string; pending: GiftOfferData; data: ReviewData }) => (
  <div className="pending-offer">
    <strong>{offerer} oferuje Kompromis</strong>
    <OfferCards list={pending.cards} cards={data.cards} />
    <span className="muted">Drugi gracz wybiera 1 kartę.</span>
  </div>
);

const CompetitionOffer = ({
  offerer,
  pending,
  data,
}: {
  offerer: string;
  pending: CompetitionOfferData;
  data: ReviewData;
}) => (
  <div className="pending-offer">
    <strong>{offerer} oferuje Podwójny Podarunek</strong>
    {pending.groups.map((group, index) => (
      <span key={index}>
        {index > 0 ? <span className="muted">albo</span> : null}
        <span className="offer-group">
          <OfferCards list={group} cards={data.cards} />
        </span>
      </span>
    ))}
    <span className="muted">Drugi gracz wybiera zestaw.</span>
  </div>
);

export const PendingOffer = ({
  pending,
  data,
  names,
}: {
  pending: PendingOfferData | null;
  data: ReviewData;
  names: Record<string, string>;
}) => {
  if (!pending) {
    return null;
  }
  const offererName = names[pending.offerer];
  const offerer = offererName === undefined || offererName === "" ? pending.offerer : offererName;
  if (pending.kind === "gift") {
    return <GiftOffer offerer={offerer} pending={pending} data={data} />;
  }
  return <CompetitionOffer offerer={offerer} pending={pending} data={data} />;
};
