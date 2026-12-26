import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { CardFace, CardStack } from "../components/cards.tsx";
import type { Card, PlayerSide, SessionSnapshot } from "./types.ts";
import { EmptyDash } from "./ui.tsx";

type PileKind = "secret" | "discard" | "hand";

const PILE_WIDTH: Record<PileKind, string> = {
  secret: "w-[94px]",
  discard: "w-[122px]",
  hand: "w-[226px]",
};

const UnknownCards = ({ count }: { count: number }) => (
  <CardStack cards={Array.from({ length: count }, () => null)} size="sm" nowrap />
);

const SecretContent = ({ card, unknown }: { card: Card | null; unknown?: boolean }) => {
  if (card !== null && card !== undefined) {
    return <CardFace card={card} size="sm" />;
  }
  if (unknown === true) {
    return <UnknownCards count={1} />;
  }
  return <EmptyDash />;
};

const DiscardContent = ({ session, side }: { session: SessionSnapshot; side: PlayerSide }) => {
  if (session.discards[side].length) {
    return <CardStack cards={session.discards[side]} size="sm" />;
  }
  if (side === "human" && session.unknown.trade_off > 0) {
    return <UnknownCards count={session.unknown.trade_off} />;
  }
  return <EmptyDash />;
};

const cardCountLabel = (count: number) => {
  if (count === 1) {
    return "1 karta";
  }
  if (count >= 2 && count <= 4) {
    return `${count} karty`;
  }
  return `${count} kart`;
};

const Pile = ({
  label,
  count = "",
  kind,
  children,
}: {
  label: string;
  count?: string;
  kind: PileKind;
  children: ReactNode;
}) => (
  <div
    className={cn(
      "min-h-[66px] flex-none rounded-[10px] border border-line bg-raised px-2.5 pt-2 pb-2",
      PILE_WIDTH[kind]
    )}
  >
    <span className="mb-1.5 flex items-center justify-between gap-1.5 text-[9.5px] font-bold tracking-[0.09em] text-text-2 uppercase">
      <span>{label}</span>
      {count ? (
        <span className="rounded-full bg-surface px-1.5 py-px font-mono text-[10px] font-bold tracking-normal text-foreground">
          {count}
        </span>
      ) : null}
    </span>
    <div className="flex min-h-9 flex-nowrap items-center gap-1">{children}</div>
  </div>
);

export const HumanPiles = ({ session }: { session: SessionSnapshot }) => {
  const secretCount = session.secrets.human !== null || session.unknown.secret ? 1 : 0;
  const discardCount = session.discards.human.length || (session.unknown.trade_off > 0 ? 2 : 0);
  const handCount = session.hand_counts.human;
  return (
    <div className="ml-auto flex min-w-0 flex-none flex-nowrap gap-2 max-sm:ml-0 max-sm:basis-full max-sm:flex-wrap">
      <Pile label="Sekret" count={`${secretCount}/1`} kind="secret">
        <SecretContent card={session.secrets.human} unknown={session.unknown.secret} />
      </Pile>
      <Pile label="Odrzucone" count={`${discardCount}/2`} kind="discard">
        <DiscardContent session={session} side="human" />
      </Pile>
      <Pile label="Ręka" count={cardCountLabel(handCount)} kind="hand">
        {handCount ? <UnknownCards count={handCount} /> : <EmptyDash />}
      </Pile>
    </div>
  );
};

export const BotPiles = ({ session }: { session: SessionSnapshot }) => (
  <div className="ml-auto flex min-w-0 flex-none flex-nowrap gap-2 max-sm:ml-0 max-sm:basis-full max-sm:flex-wrap">
    <Pile label="Sekret" kind="secret">
      <SecretContent card={session.secrets.bot} />
    </Pile>
    <Pile label="Odrzucone" kind="discard">
      <DiscardContent session={session} side="bot" />
    </Pile>
    <Pile label="Ręka bota" kind="hand">
      <CardStack cards={session.hands.bot} size="sm" nowrap />
    </Pile>
  </div>
);
