import { Fragment } from "react";

import { cn } from "@/lib/utils";

import { CardFace } from "../components/cards.tsx";
import type { CardInfo } from "../components/cards.tsx";
import { MUTED, PANEL } from "./classes.ts";
import type {
  CompetitionOffer as CompetitionOfferData,
  GiftOffer as GiftOfferData,
  PendingOffer as PendingOfferData,
  ReviewData,
} from "./types.ts";

const OFFER = cn(PANEL, "flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2 text-[13px]");
const PICKED = "text-[9px] leading-none font-bold tracking-[0.08em] text-primary uppercase whitespace-nowrap";

interface OfferCardsProps {
  list: number[];
  cards: readonly CardInfo[];
  chosen?: number | null;
  labels?: boolean;
}

const OfferCards = ({ list, cards, chosen = null, labels = false }: OfferCardsProps) => (
  <span className="inline-flex flex-wrap items-end justify-center gap-1">
    {list
      .map((card, index) => ({ card, index }))
      .toSorted((a, b) => a.card - b.card)
      .map(({ card, index }) => (
        <span key={index} className="inline-flex flex-col items-center gap-[3px]">
          <CardFace
            card={card}
            cards={cards}
            size="sm"
            className={chosen === index ? "outline outline-2 outline-offset-2 outline-primary" : undefined}
          />
          {labels ? <span className={cn(PICKED, chosen === index ? "" : "invisible")}>wybrano</span> : null}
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
  <div className={OFFER}>
    <strong>{offerer} oferuje Kompromis</strong>
    <OfferCards list={pending.cards} cards={data.cards} chosen={choice} labels />
    {choice === null ? <span className={MUTED}>Drugi gracz wybiera 1 kartę.</span> : null}
  </div>
);

interface CompetitionOfferProps {
  offerer: string;
  pending: CompetitionOfferData;
  data: ReviewData;
  choice: number | null;
}

const OfferGroup = ({ group, cards, chosen }: { group: number[]; cards: readonly CardInfo[]; chosen: boolean }) => (
  <span
    className={cn(
      "inline-flex flex-col items-center gap-0.5 rounded-xl border px-[5px] py-[3px]",
      chosen ? "border-primary bg-accent-soft" : "border-transparent"
    )}
  >
    <OfferCards list={group} cards={cards} />
    <span className={cn(PICKED, chosen ? "" : "invisible")}>wybrany zestaw</span>
  </span>
);

const CompetitionOffer = ({ offerer, pending, data, choice }: CompetitionOfferProps) => (
  <div className={OFFER}>
    <strong>{offerer} oferuje Podwójny Podarunek</strong>
    <div className="inline-flex flex-wrap items-center justify-center gap-2.5">
      {pending.groups.map((group, index) => (
        <Fragment key={index}>
          {index > 0 ? <span className="self-center text-xs font-semibold text-text-2">albo</span> : null}
          <OfferGroup group={group} cards={data.cards} chosen={choice === index} />
        </Fragment>
      ))}
    </div>
    {choice === null ? <span className={MUTED}>Drugi gracz wybiera zestaw.</span> : null}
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
