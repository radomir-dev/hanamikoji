import { useT } from "@/lib/i18n/use-t.ts";

import { Board } from "../components/game-table/board.tsx";
import { SeatZone } from "../components/game-table/seat.tsx";
import { PlayOfferTray } from "./play-offer-tray.tsx";
import { PlayPlayerPanel } from "./play-player-panel.tsx";
import { topSeat } from "./play-table.tsx";
import type { PlaySnapshot } from "./types.ts";

interface PlayHumanTableProps {
  snapshot: PlaySnapshot;
  actionError: string;
  onAction: (action: unknown) => void;
  onChoice: (choice: number) => void;
  onNextRound: () => void;
}

export const PlayHumanTable = ({ snapshot, actionError, onAction, onChoice, onNextRound }: PlayHumanTableProps) => {
  const t = useT();
  const top = topSeat(snapshot, false);
  return (
    <section className="table-scene flex flex-col gap-3 rounded-[22px] border border-line bg-raised p-3.5 shadow-card max-md:min-h-0 max-md:flex-1 max-md:gap-1 max-md:rounded-xl max-md:p-1.5 max-md:shadow-none max-sm:gap-2.5 max-sm:rounded-[18px] max-sm:p-2.5">
      <div className="relative">
        <SeatZone seat={top} position="top" />
        <PlayOfferTray snapshot={snapshot} onChoice={onChoice} />
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <div className="w-full">
          <Board
            marks={snapshot.marks}
            publicTop={snapshot.public.bot}
            publicBottom={snapshot.public.human}
            topSeat={0}
            bottomSeat={1}
            topName={top.name}
            bottomName={t("common.you")}
          />
        </div>
      </div>
      <PlayPlayerPanel snapshot={snapshot} actionError={actionError} onAction={onAction} onNextRound={onNextRound} />
    </section>
  );
};
