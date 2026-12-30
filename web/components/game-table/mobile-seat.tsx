import { ActionTileArt } from "@/components/artwork/card-art.tsx";
import { PersonaAvatar } from "@/components/persona.tsx";
import { useT } from "@/lib/i18n/use-t.ts";
import { avatarPersona, personaFor } from "@/personas.ts";

import { ACTION_ORDER, ACTIONS, CardStack } from "../cards.tsx";
import type { PileContent, TableSeat } from "./types.ts";

export const seatPersona = (seat: TableSeat) =>
  seat.botName === undefined ? avatarPersona(seat.avatarId ?? "") : personaFor(seat.botName);

export const ActionTokens = ({ used, starter }: { used: readonly string[]; starter: boolean }) => {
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

const pileCards = (content: PileContent): readonly (number | null)[] => {
  if (content.kind === "empty") {
    return [];
  }
  if (content.kind === "unknown") {
    return Array.from({ length: content.count }, () => null);
  }
  return content.cards;
};

export const MobilePile = ({ label, content }: { label: string; content: PileContent }) => {
  const cards = pileCards(content);
  return (
    <div className="flex min-w-0 items-center gap-1">
      <span className="shrink-0 text-[8px] font-bold tracking-[0.05em] text-text-2 uppercase">{label}</span>
      {cards.length === 0 ? (
        <span className="text-[10px] text-text-2 opacity-65">—</span>
      ) : (
        <CardStack cards={cards} size="xs" nowrap />
      )}
    </div>
  );
};

const HandRow = ({ seat }: { seat: TableSeat }) => {
  const t = useT();
  return (
    <div className="flex min-h-[21px] items-center bg-raised/60">
      <MobilePile label={t("game.table.hand")} content={seat.piles.hand} />
    </div>
  );
};

const CoveredRow = ({ seat }: { seat: TableSeat }) => {
  const t = useT();
  return (
    <div className="flex min-h-[21px] items-center gap-2 bg-raised/60">
      <MobilePile label={t("game.table.secret")} content={seat.piles.secret} />
      <MobilePile label={t("game.table.discards")} content={seat.piles.discards} />
    </div>
  );
};

const IdentityRow = ({ seat }: { seat: TableSeat }) => {
  const t = useT();
  const persona = seatPersona(seat);
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      {persona === undefined ? null : <PersonaAvatar persona={persona} className="size-4 shrink-0" />}
      <span className="min-w-0 flex-1 truncate text-[9px] font-bold tracking-[0.05em] uppercase">{seat.name}</span>
      <strong className="font-serif text-sm leading-none">{seat.score}</strong>
      <span className="text-[8px] text-text-2">{t("game.table.pts")}</span>
      <span className="text-[8px] whitespace-nowrap text-text-2">
        {t("game.table.geishas", { count: seat.geishas })}
      </span>
      <div className="tokens flex flex-none items-center gap-0.5 [--tile-w:20px]">
        <ActionTokens used={seat.used} starter={seat.starter} />
      </div>
    </div>
  );
};

export const MobileSeat = ({ seat, position }: { seat: TableSeat; position: "top" | "bottom" }) => (
  <div className="flex w-full flex-col gap-0.5 md:hidden">
    {position === "top" ? (
      <>
        <HandRow seat={seat} />
        <IdentityRow seat={seat} />
        <CoveredRow seat={seat} />
      </>
    ) : (
      <>
        <CoveredRow seat={seat} />
        <IdentityRow seat={seat} />
        <HandRow seat={seat} />
      </>
    )}
  </div>
);
