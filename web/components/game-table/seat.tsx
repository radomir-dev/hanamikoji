import type { ReactNode } from "react";

import { ActionTileArt } from "@/components/artwork/card-art.tsx";
import { PersonaBadge } from "@/components/persona.tsx";
import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";
import { avatarPersona, personaFor } from "@/personas.ts";

import { ACTION_ORDER, ACTIONS, CardStack } from "../cards.tsx";
import type { PileContent, SeatPiles as SeatPilesModel, TableSeat } from "./types.ts";

type PileKind = "secret" | "discard" | "hand";

const PILE_WIDTH: Record<PileKind, string> = {
  secret: "w-[94px]",
  discard: "w-[122px]",
  hand: "w-[226px]",
};

const EmptyDash = () => <span className="text-text-2 opacity-[0.65]">—</span>;

const UsedActions = ({ used, starter }: { used: readonly string[]; starter: boolean }) => {
  const t = useT();
  return ACTION_ORDER.map((name) => (
    <ActionTileArt
      key={name}
      action={name}
      starter={starter}
      used={used.includes(name)}
      label={t(ACTIONS[name].labelKey)}
    />
  ));
};

const Unknown = ({ count }: { count: number }) => (
  <CardStack cards={Array.from({ length: count }, () => null)} size="sm" nowrap />
);

const PileBody = ({ content }: { content: PileContent }) => {
  if (content.kind === "empty") {
    return <EmptyDash />;
  }
  if (content.kind === "unknown") {
    return <Unknown count={content.count} />;
  }
  return <CardStack cards={content.cards} size="sm" nowrap />;
};

const pileCount = (content: PileContent): number => {
  if (content.kind === "cards") {
    return content.cards.length;
  }
  if (content.kind === "unknown") {
    return content.count;
  }
  return 0;
};

const Pile = ({
  label,
  count,
  kind,
  children,
}: {
  label: string;
  count: string;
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
      <span className="inline-flex items-center justify-center rounded-full bg-surface px-1.5 py-[3px] font-mono text-[10px] leading-none font-bold tracking-normal text-foreground">
        {count}
      </span>
    </span>
    <div className="flex min-h-9 flex-nowrap items-center gap-1">{children}</div>
  </div>
);

const SeatPiles = ({ piles }: { piles: SeatPilesModel }) => {
  const t = useT();
  return (
    <div className="ml-auto flex min-w-0 flex-none flex-nowrap gap-2 max-sm:ml-0 max-sm:basis-full max-sm:flex-wrap">
      <Pile label={t("game.table.secret")} count={`${pileCount(piles.secret)}/1`} kind="secret">
        <PileBody content={piles.secret} />
      </Pile>
      <Pile label={t("game.table.discards")} count={`${pileCount(piles.discards)}/2`} kind="discard">
        <PileBody content={piles.discards} />
      </Pile>
      <Pile label={t("game.table.hand")} count={`${pileCount(piles.hand)}`} kind="hand">
        <PileBody content={piles.hand} />
      </Pile>
    </div>
  );
};

const seatPersona = (seat: TableSeat) =>
  seat.botName === undefined ? avatarPersona(seat.avatarId ?? "") : personaFor(seat.botName);

const SeatPersona = ({ seat }: { seat: TableSeat }) => {
  const persona = seatPersona(seat);
  return persona === undefined ? <span className="h-9" aria-hidden="true" /> : <PersonaBadge persona={persona} />;
};

const SeatIdentity = ({ seat, position }: { seat: TableSeat; position: "top" | "bottom" }) => {
  const t = useT();
  return (
    <div className="flex min-w-0 flex-none flex-col items-start gap-1 max-sm:basis-full">
      <span
        className={cn(
          "text-[10px] font-bold tracking-[0.08em] whitespace-nowrap uppercase",
          position === "top" ? "text-primary" : "text-text-2"
        )}
      >
        {seat.name}
      </span>
      <SeatPersona seat={seat} />
      <div className="flex min-w-0 items-center gap-2.5 max-sm:flex-wrap max-sm:gap-x-2.5 max-sm:gap-y-1">
        <div className="flex flex-nowrap items-baseline gap-x-1.5 gap-y-0.5">
          <strong className="font-serif text-3xl leading-none">{seat.score}</strong>
          <span className="text-[11px] text-text-2">{t("game.table.pts")}</span>
          <em className="ml-0.5 text-[11.5px] text-text-2 not-italic">
            {t("game.table.geishas", { count: seat.geishas })}
          </em>
        </div>
        <div className="tokens flex flex-nowrap items-center justify-start gap-1.5 [--tile-w:48px] max-sm:ml-auto">
          <UsedActions used={seat.used} starter={seat.starter} />
        </div>
      </div>
    </div>
  );
};

export const SeatZone = ({ seat, position }: { seat: TableSeat; position: "top" | "bottom" }) => (
  <section
    className={cn(
      "flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[15px] border border-line bg-surface px-3.5 py-3 max-sm:gap-x-3.5 max-sm:gap-y-2.5 max-sm:p-2.5",
      position === "top" ? "border-l-4 border-l-primary" : "border-l-4 border-l-text-2",
      seat.active && "ring-2 ring-primary"
    )}
    aria-label={seat.name}
  >
    <SeatIdentity seat={seat} position={position} />
    <SeatPiles piles={seat.piles} />
  </section>
);
