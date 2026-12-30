import type { ReactNode } from "react";

import { useT } from "@/lib/i18n/use-t.ts";

import { CardFace, cardName } from "../components/cards.tsx";
import { countCards } from "./card-counts.ts";
import type { Card, PromptBodyProps } from "./types.ts";
import { PromptLead } from "./ui.tsx";

const PickButton = ({ title, onPick, children }: { title: string; onPick: () => void; children: ReactNode }) => (
  <button
    type="button"
    className="pick-card block transition-transform hover:-translate-y-[3px]"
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

const PoolPick = ({ counts, title, onPick }: { counts: number[]; title: string; onPick: (card: Card) => void }) => {
  const t = useT();
  return (
    <div className="flex flex-wrap items-start gap-4 px-0.5 py-1 max-md:flex-nowrap max-md:gap-1 max-md:[--card-w:clamp(30px,min(11vw,9dvh),54px)]">
      {counts.map((count, card) =>
        count > 0 ? (
          <PickCard
            key={card}
            card={card}
            title={`${title}: ${cardName(t, card)}`}
            onPick={() => {
              onPick(card);
            }}
          />
        ) : null
      )}
    </div>
  );
};

export const DrawPrompt = ({ session, handlers }: PromptBodyProps) => {
  const t = useT();
  return (
    <>
      <h2>{t("debugger.prompt.drawTitle")}</h2>
      <PromptLead>{t("debugger.prompt.drawLead")}</PromptLead>
      <PoolPick
        counts={countCards(session.hands.human)}
        title={t("debugger.prompt.drawPool")}
        onPick={handlers.handleDrawCard}
      />
    </>
  );
};

export const RevealPrompt = ({ session, handlers }: PromptBodyProps) => {
  const t = useT();
  return (
    <>
      <h2>{t("debugger.prompt.revealTitle")}</h2>
      <PoolPick
        counts={countCards(session.hands.human)}
        title={t("debugger.prompt.revealPool")}
        onPick={handlers.handleRevealCard}
      />
    </>
  );
};

const GroupPick = ({
  group,
  index,
  onPick,
}: {
  group: (Card | null)[];
  index: number;
  onPick: (i: number) => void;
}) => {
  const t = useT();
  return (
    <PickButton
      title={t("debugger.prompt.pickGroup")}
      onPick={() => {
        onPick(index);
      }}
    >
      <span className="inline-flex gap-1.5 max-md:gap-1">
        {group.map((card, i) => (
          <CardFace key={i} card={card} size="xl" className="max-md:w-[58px]" />
        ))}
      </span>
    </PickButton>
  );
};

const GiftChoices = ({ cards, onPick }: { cards: (Card | null)[]; onPick: (i: number) => void }) => {
  const t = useT();
  return (
    <div className="offer-row flex flex-wrap items-stretch gap-4 max-md:gap-2">
      {cards.map((card, index) => (
        <PickCard
          key={index}
          card={card}
          title={t("debugger.prompt.pickCard")}
          onPick={() => {
            onPick(index);
          }}
        />
      ))}
    </div>
  );
};

const OfferChoices = ({
  pending,
  onPick,
}: {
  pending: NonNullable<PromptBodyProps["session"]["pending"]>;
  onPick: (i: number) => void;
}) => {
  if (pending.kind === "gift") {
    return <GiftChoices cards={pending.cards} onPick={onPick} />;
  }
  return (
    <div className="offer-row flex flex-wrap items-stretch gap-x-12 gap-y-4 max-md:gap-x-8 max-md:gap-y-2 max-md:[--card-w:clamp(42px,min(15vw,11dvh),76px)]">
      {pending.groups.map((group, index) => (
        <GroupPick key={index} group={group} index={index} onPick={onPick} />
      ))}
    </div>
  );
};

export const OfferPrompt = ({ session, handlers }: PromptBodyProps) => {
  const t = useT();
  const { pending } = session;
  if (!pending) {
    return null;
  }
  const onPick = handlers.handlePickOffer;
  return (
    <>
      <h2>{pending.kind === "gift" ? t("debugger.prompt.giftTitle") : t("debugger.prompt.competitionTitle")}</h2>
      <PromptLead>
        {pending.kind === "gift" ? t("debugger.prompt.giftLead") : t("debugger.prompt.competitionLead")}
      </PromptLead>
      <OfferChoices pending={pending} onPick={onPick} />
    </>
  );
};
