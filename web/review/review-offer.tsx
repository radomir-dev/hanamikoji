import { CardFace } from "../components/cards.tsx";
import type { CardInfo } from "../components/cards.tsx";
import { MUTED } from "./classes.ts";
import type {
  CompetitionOffer as CompetitionOfferData,
  GiftOffer as GiftOfferData,
  PendingOffer as PendingOfferData,
  ReviewData,
} from "./types.ts";

const OFFER_ROW =
  "flex flex-wrap items-center gap-x-2.5 gap-y-[7px] rounded-[10px] bg-accent-soft px-[11px] py-2 text-[12.5px]";

const OfferCards = ({ list, cards }: { list: number[]; cards: readonly CardInfo[] }) => (
  <span className="inline-flex flex-wrap items-center gap-[3px] align-middle">
    {[...list]
      .toSorted((a, b) => a - b)
      .map((card, index) => (
        <CardFace key={index} card={card} cards={cards} />
      ))}
  </span>
);

const GiftOffer = ({ offerer, pending, data }: { offerer: string; pending: GiftOfferData; data: ReviewData }) => (
  <div className={OFFER_ROW}>
    <strong>{offerer} oferuje Kompromis</strong>
    <OfferCards list={pending.cards} cards={data.cards} />
    <span className={MUTED}>Drugi gracz wybiera 1 kartę.</span>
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
  <div className={OFFER_ROW}>
    <strong>{offerer} oferuje Podwójny Podarunek</strong>
    {pending.groups.map((group, index) => (
      <span key={index}>
        {index > 0 ? <span className={MUTED}>albo</span> : null}
        <span className="inline-flex">
          <OfferCards list={group} cards={data.cards} />
        </span>
      </span>
    ))}
    <span className={MUTED}>Drugi gracz wybiera zestaw.</span>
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
