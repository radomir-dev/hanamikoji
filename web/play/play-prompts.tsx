import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/use-t.ts";
import type { Translate } from "@/lib/i18n/use-t.ts";

import { CardFace } from "../components/cards.tsx";
import type { PlayOffer, PlaySnapshot } from "./types.ts";

export const Lead = ({ children }: { children: ReactNode }) => (
  <p className="m-0 text-[13px] leading-relaxed text-text-2">{children}</p>
);

const PickCard = ({ card, onPick }: { card: number; onPick: () => void }) => {
  const t = useT();
  return (
    <button
      type="button"
      className="pick-card block rounded-lg p-0 transition-transform hover:-translate-y-[3px]"
      title={t("play.offer.pickCard")}
      onClick={onPick}
    >
      <CardFace card={card} size="xl" className="max-md:w-[64px]" />
    </button>
  );
};

const GiftOffer = ({ cards, onPick }: { cards: number[]; onPick: (choice: number) => void }) => (
  <div className="offer-row flex flex-wrap items-stretch gap-4 max-md:gap-2">
    {cards.map((card, index) => (
      <PickCard
        key={index}
        card={card}
        onPick={() => {
          onPick(index);
        }}
      />
    ))}
  </div>
);

const CompetitionOffer = ({ groups, onPick }: { groups: number[][]; onPick: (choice: number) => void }) => {
  const t = useT();
  return (
    <div className="offer-row flex flex-wrap items-stretch gap-4 max-md:gap-2">
      {groups.map((group, index) => (
        <button
          key={index}
          type="button"
          className="pick-card block rounded-lg p-0 transition-transform hover:-translate-y-[3px]"
          title={t("play.offer.pickGroup")}
          aria-label={t("play.offer.pickGroupLabel", { n: index + 1 })}
          onClick={() => {
            onPick(index);
          }}
        >
          <span className="inline-flex gap-2">
            {group.map((card, cardIndex) => (
              <CardFace key={cardIndex} card={card} size="xl" className="max-md:w-[58px]" />
            ))}
          </span>
        </button>
      ))}
    </div>
  );
};

const offerTitle = (offer: PlayOffer, t: Translate): string =>
  offer.kind === "gift" ? t("play.offer.giftTitle") : t("play.offer.competitionTitle");

export const PlayOfferPrompt = ({ snapshot, onPick }: { snapshot: PlaySnapshot; onPick: (choice: number) => void }) => {
  const t = useT();
  const { pending } = snapshot;
  if (pending === null) {
    return null;
  }
  return (
    <>
      <h2 className="font-serif text-xl leading-tight font-semibold">{offerTitle(pending, t)}</h2>
      {pending.kind === "gift" ? (
        <GiftOffer cards={pending.cards} onPick={onPick} />
      ) : (
        <CompetitionOffer groups={pending.groups} onPick={onPick} />
      )}
    </>
  );
};

const SecretReveal = ({ name, card }: { name: string; card: number | null }) => {
  const t = useT();
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-[10px] font-bold tracking-[0.08em] text-text-2 uppercase">
        {t("play.secret.reveal", { name })}
      </span>
      {card === null ? (
        <span className="text-text-2">—</span>
      ) : (
        <CardFace card={card} size="xl" className="max-md:w-[64px]" />
      )}
    </div>
  );
};

const secondSeatName = (snapshot: PlaySnapshot, t: Translate): string =>
  snapshot.mode === "bots" ? (snapshot.opponent?.name ?? t("common.bot")) : t("common.you");

export const scoreLine = (snapshot: PlaySnapshot, t: Translate): string => {
  const { score, geishas } = snapshot;
  const names = snapshot.mode === "bots" ? `${secondSeatName(snapshot, t)} : ${snapshot.bot.name} — ` : "";
  return t("play.score.line", {
    names,
    human: score.human,
    bot: score.bot,
    geishasHuman: geishas.human,
    geishasBot: geishas.bot,
  });
};

const qualifies = (snapshot: PlaySnapshot, side: "human" | "bot"): boolean =>
  snapshot.score[side] >= 11 || snapshot.geishas[side] >= 4;

export const winReason = (snapshot: PlaySnapshot, t: Translate): string => {
  const { winner } = snapshot;
  if (winner === null || winner === "draw" || !qualifies(snapshot, winner)) {
    return "";
  }
  const loser = winner === "human" ? "bot" : "human";
  if (qualifies(snapshot, loser)) {
    return t("play.win.combined", { winner: snapshot.score[winner], loser: snapshot.score[loser] });
  }
  return snapshot.score[winner] >= 11 ? t("play.win.reasonPoints") : t("play.win.reasonGeishas");
};

export const RoundEndPrompt = ({ snapshot, onNext }: { snapshot: PlaySnapshot; onNext: () => void }) => {
  const t = useT();
  const { revealed_secrets: secrets } = snapshot;
  return (
    <>
      <h2 className="font-serif text-xl leading-tight font-semibold">
        {t("play.round.end", { round: snapshot.round })}
      </h2>
      <Lead>{scoreLine(snapshot, t)}</Lead>
      {secrets === null ? null : (
        <div className="flex flex-wrap items-end gap-4 max-md:gap-3">
          <SecretReveal name={snapshot.bot.name} card={secrets[0] ?? null} />
          <SecretReveal name={secondSeatName(snapshot, t)} card={secrets[1] ?? null} />
        </div>
      )}
      <div className="mt-auto flex min-h-10 items-center justify-end gap-2.5 pt-1">
        <Button onClick={onNext}>{t("play.round.next")}</Button>
      </div>
    </>
  );
};
