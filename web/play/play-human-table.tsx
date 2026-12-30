import { useT } from "@/lib/i18n/use-t.ts";

import { PlayBoardSlots } from "./play-board-slots.tsx";
import { PlayCardLayer } from "./play-card-layer.tsx";
import { SlotContext } from "./play-slot-context.ts";
import { useSlotLayout } from "./play-slot-layout.ts";
import { BottomPanel, OfferStrip, TopPanel } from "./play-table-panels.tsx";
import { topSeat } from "./play-table.tsx";
import type { PlaySnapshot } from "./types.ts";
import { usePlayCards } from "./use-play-cards.ts";

interface PlayHumanTableProps {
  snapshot: PlaySnapshot;
  actionError: string;
  onAction: (action: unknown) => void;
  onChoice: (choice: number) => void;
  onNextRound: () => void;
}

export const PlayHumanTable = ({ snapshot, actionError, onAction, onChoice, onNextRound }: PlayHumanTableProps) => {
  const t = useT();
  const cards = usePlayCards(snapshot, onAction, onChoice);
  const top = topSeat(snapshot, false);
  const layout = useSlotLayout();
  return (
    <section
      ref={layout.tableRef}
      className="table-scene relative flex flex-col gap-1 rounded-[22px] border border-line bg-raised p-1 shadow-card max-md:gap-1 max-md:rounded-xl max-md:shadow-none md:mx-auto md:w-full md:max-w-[860px] md:gap-2 md:p-3.5"
    >
      <SlotContext.Provider value={layout.registerSlot}>
        <TopPanel snapshot={snapshot} top={top} cards={cards} />
        <OfferStrip snapshot={snapshot} cards={cards} />
        <PlayBoardSlots snapshot={snapshot} pieces={cards.pieces} topName={top.name} bottomName={t("common.you")} />
        <BottomPanel snapshot={snapshot} cards={cards} actionError={actionError} onNextRound={onNextRound} />
        <PlayCardLayer
          pieces={cards.pieces}
          tiles={cards.tiles}
          rects={layout.rects}
          selectedIds={[...cards.lockedIds, ...cards.selectedIds]}
          selectedAction={cards.actionName}
          snapshot={snapshot}
        />
      </SlotContext.Provider>
    </section>
  );
};
