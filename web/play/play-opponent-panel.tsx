import { seatPersona, ActionTokens, MobilePile } from "@/components/game-table/mobile-seat.tsx";
import type { TableSeat } from "@/components/game-table/types.ts";
import { PersonaAvatar } from "@/components/persona.tsx";
import { useT } from "@/lib/i18n/use-t.ts";

import { PlayOfferTray } from "./play-offer-tray.tsx";
import type { PlaySnapshot } from "./types.ts";

const OpponentPiles = ({ top }: { top: TableSeat }) => {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 max-md:gap-x-2">
      <MobilePile label={t("game.table.hand")} content={top.piles.hand} />
      <MobilePile label={t("game.table.secret")} content={top.piles.secret} />
      <MobilePile label={t("game.table.discards")} content={top.piles.discards} />
    </div>
  );
};

const OpponentTopRow = ({ top }: { top: TableSeat }) => {
  const t = useT();
  const persona = seatPersona(top);
  return (
    <div className="flex min-w-0 items-center gap-2">
      {persona === undefined ? null : <PersonaAvatar persona={persona} className="size-5 shrink-0" />}
      <span className="min-w-0 truncate text-[10px] font-bold tracking-[0.08em] uppercase">{top.name}</span>
      <strong className="font-serif text-2xl leading-none max-md:text-xl">{top.score}</strong>
      <span className="text-[10px] text-text-2">{t("game.table.pts")}</span>
      <em className="text-[11px] whitespace-nowrap text-text-2 not-italic">
        {t("game.table.geishas", { count: top.geishas })}
      </em>
      <div className="tokens ml-auto flex flex-none items-center gap-1 [--tile-w:34px] max-md:[--tile-w:20px]">
        <ActionTokens used={top.used} starter={top.starter} />
      </div>
    </div>
  );
};

interface PlayOpponentPanelProps {
  snapshot: PlaySnapshot;
  top: TableSeat;
  onChoice: (choice: number) => void;
}

export const PlayOpponentPanel = ({ snapshot, top, onChoice }: PlayOpponentPanelProps) => {
  const hasOffer = snapshot.phase === "human_choice" && snapshot.pending !== null;
  return (
    <section
      className="rounded-[15px] border border-l-4 border-line border-l-primary bg-surface px-3.5 py-2 max-md:px-2 max-md:py-1.5"
      aria-label={top.name}
    >
      <OpponentTopRow top={top} />
      <div className="mt-1 flex min-h-[76px] items-center justify-center">
        {hasOffer ? <PlayOfferTray snapshot={snapshot} onChoice={onChoice} /> : <OpponentPiles top={top} />}
      </div>
    </section>
  );
};
