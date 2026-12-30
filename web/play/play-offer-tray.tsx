import { useT } from "@/lib/i18n/use-t.ts";

import { CardFace } from "../components/cards.tsx";
import type { PlayOffer, PlaySnapshot } from "./types.ts";

const OfferCard = ({ card, title, onPick }: { card: number; title: string; onPick: () => void }) => (
  <button type="button" className="rounded-lg p-0" title={title} aria-label={title} onClick={onPick}>
    <CardFace card={card} size="offer" />
  </button>
);

const GiftChoice = ({ cards, onPick }: { cards: number[]; onPick: (index: number) => void }) => {
  const t = useT();
  return (
    <div className="flex items-center gap-2">
      {cards.map((card, index) => (
        <OfferCard
          key={index}
          card={card}
          title={t("play.offer.pickCard")}
          onPick={() => {
            onPick(index);
          }}
        />
      ))}
    </div>
  );
};

const CompetitionChoice = ({ groups, onPick }: { groups: number[][]; onPick: (index: number) => void }) => {
  const t = useT();
  return (
    <div className="flex items-center gap-4 max-md:gap-3">
      {groups.map((group, index) => (
        <button
          key={index}
          type="button"
          className="flex items-center gap-1 rounded-lg p-0"
          title={t("play.offer.pickGroup")}
          aria-label={t("play.offer.pickGroupLabel", { n: index + 1 })}
          onClick={() => {
            onPick(index);
          }}
        >
          {group.map((card, cardIndex) => (
            <CardFace key={cardIndex} card={card} size="offer" />
          ))}
        </button>
      ))}
    </div>
  );
};

const OfferContent = ({ offer, onPick }: { offer: PlayOffer; onPick: (index: number) => void }) => {
  const t = useT();
  const title = offer.kind === "gift" ? t("play.offer.giftTitle") : t("play.offer.competitionTitle");
  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1 rounded-[15px] bg-surface px-2">
      <span className="text-[11px] leading-none font-bold text-primary">{title}</span>
      {offer.kind === "gift" ? (
        <GiftChoice cards={offer.cards} onPick={onPick} />
      ) : (
        <CompetitionChoice groups={offer.groups} onPick={onPick} />
      )}
    </div>
  );
};

export const PlayOfferTray = ({
  snapshot,
  onChoice,
}: {
  snapshot: PlaySnapshot;
  onChoice: (choice: number) => void;
}) => {
  const pending = snapshot.phase === "human_choice" ? snapshot.pending : null;
  if (pending === null) {
    return null;
  }
  return <OfferContent offer={pending} onPick={onChoice} />;
};
