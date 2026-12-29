import { Fragment } from "react";

import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { CardFace } from "../components/cards.tsx";
import { MUTED, PANEL } from "./classes.ts";
import type {
  CompetitionOffer as CompetitionOfferData,
  GiftOffer as GiftOfferData,
  PendingOffer as PendingOfferData,
} from "./types.ts";

const OFFER = cn(PANEL, "flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2 text-[13px]");
const PICKED = "text-[9px] leading-none font-bold tracking-[0.08em] text-primary uppercase whitespace-nowrap";

interface OfferCardsProps {
  list: number[];
  chosen?: number | null;
  labels?: boolean;
}

const OfferCards = ({ list, chosen = null, labels = false }: OfferCardsProps) => {
  const t = useT();
  return (
    <span className="inline-flex flex-wrap items-end justify-center gap-1">
      {list
        .map((card, index) => ({ card, index }))
        .toSorted((a, b) => a.card - b.card)
        .map(({ card, index }) => (
          <span key={index} className="inline-flex flex-col items-center gap-[3px]">
            <CardFace
              card={card}
              size="sm"
              className={chosen === index ? "outline outline-2 outline-offset-2 outline-primary" : undefined}
            />
            {labels ? (
              <span className={cn(PICKED, chosen === index ? "" : "invisible")}>{t("review.offer.picked")}</span>
            ) : null}
          </span>
        ))}
    </span>
  );
};

const GiftOffer = ({
  offerer,
  pending,
  choice,
}: {
  offerer: string;
  pending: GiftOfferData;
  choice: number | null;
}) => {
  const t = useT();
  return (
    <div className={OFFER}>
      <strong>{t("review.offer.giftBy", { offerer })}</strong>
      <OfferCards list={pending.cards} chosen={choice} labels />
      {choice === null ? <span className={MUTED}>{t("review.offer.giftHint")}</span> : null}
    </div>
  );
};

interface CompetitionOfferProps {
  offerer: string;
  pending: CompetitionOfferData;
  choice: number | null;
}

const OfferGroup = ({ group, chosen }: { group: number[]; chosen: boolean }) => {
  const t = useT();
  return (
    <span
      className={cn(
        "inline-flex flex-col items-center gap-0.5 rounded-xl border px-[5px] py-[3px]",
        chosen ? "border-primary bg-accent-soft" : "border-transparent"
      )}
    >
      <OfferCards list={group} />
      <span className={cn(PICKED, chosen ? "" : "invisible")}>{t("review.offer.groupPicked")}</span>
    </span>
  );
};

const CompetitionOffer = ({ offerer, pending, choice }: CompetitionOfferProps) => {
  const t = useT();
  return (
    <div className={OFFER}>
      <strong>{t("review.offer.competitionBy", { offerer })}</strong>
      <div className="inline-flex flex-wrap items-center justify-center gap-2.5">
        {pending.groups.map((group, index) => (
          <Fragment key={index}>
            {index > 0 ? (
              <span className="self-center text-xs font-semibold text-text-2">{t("review.offer.or")}</span>
            ) : null}
            <OfferGroup group={group} chosen={choice === index} />
          </Fragment>
        ))}
      </div>
      {choice === null ? <span className={MUTED}>{t("review.offer.competitionHint")}</span> : null}
    </div>
  );
};

export const PendingOffer = ({
  pending,
  names,
  choice = null,
}: {
  pending: PendingOfferData | null;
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
    return <GiftOffer offerer={offerer} pending={pending} choice={picked} />;
  }
  return <CompetitionOffer offerer={offerer} pending={pending} choice={picked} />;
};
