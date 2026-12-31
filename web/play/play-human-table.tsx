import { useT } from "@/lib/i18n/use-t.ts";

import { PlayBoardSlots } from "./play-board-slots.tsx";
import { PlayCardLayer } from "./play-card-layer.tsx";
import { SlotContext } from "./play-slot-context.ts";
import { useSlotLayout } from "./play-slot-layout.ts";
import { BottomPanel, OfferStrip, TopPanel } from "./play-table-panels.tsx";
import { topSeat } from "./play-table.tsx";
import type { PlaySnapshot } from "./types.ts";
import { usePlayCards } from "./use-play-cards.ts";
import { useSimplifiedCards } from "./use-simplified-cards.ts";

interface PlayHumanTableProps {
  snapshot: PlaySnapshot;
  actionError: string;
  onAction: (action: unknown) => void;
  onChoice: (choice: number) => void;
  onNewGame: () => void;
}

const TABLE_CLASS =
  "table-scene relative flex flex-col gap-1 rounded-[22px] border border-line bg-raised p-1 shadow-card max-md:gap-1 max-md:rounded-xl max-md:shadow-none md:mx-auto md:w-full md:max-w-[860px] md:gap-2 md:p-3.5 short:mx-0 short:grid short:h-full short:min-h-0 short:w-full short:max-w-none short:grid-cols-[minmax(112px,135px)_minmax(0,1fr)] md:short:grid-cols-[minmax(170px,220px)_minmax(0,1fr)] short:grid-rows-[auto_minmax(0,1fr)_auto] short:[grid-template-areas:'top_offer'_'top_board'_'top_bottom'] short:gap-1 short:rounded-xl short:border short:p-1.5 short:shadow-none";

interface PlayTableViewProps {
  snapshot: PlaySnapshot;
  cards: ReturnType<typeof usePlayCards>;
  top: ReturnType<typeof topSeat>;
  tableRef: React.RefObject<HTMLElement | null>;
  registerSlot: (id: string, el: HTMLElement | null) => void;
  rects: Record<string, import("./play-slot-context.ts").SlotRect>;
  simplified: boolean;
  actionError: string;
  onNewGame: () => void;
}

const TopArea = ({
  snapshot,
  cards,
  top,
  onNewGame,
}: Pick<PlayTableViewProps, "snapshot" | "cards" | "top" | "onNewGame">) => {
  const t = useT();
  return (
    <>
      <TopPanel snapshot={snapshot} top={top} />
      <OfferStrip snapshot={snapshot} cards={cards} onNewGame={onNewGame} />
      <PlayBoardSlots snapshot={snapshot} pieces={cards.pieces} topName={top.name} bottomName={t("common.you")} />
    </>
  );
};

type BottomAreaProps = Pick<PlayTableViewProps, "snapshot" | "cards" | "actionError" | "rects" | "simplified">;

const BottomArea = ({ snapshot, cards, actionError, rects, simplified }: BottomAreaProps) => (
  <>
    <BottomPanel snapshot={snapshot} cards={cards} actionError={actionError} />
    <PlayCardLayer
      pieces={cards.pieces}
      tiles={cards.tiles}
      rects={rects}
      selectedIds={cards.selectedIds}
      selectedAction={cards.actionName}
      snapshot={snapshot}
      simplified={simplified}
    />
  </>
);

const PlayTableView = (props: PlayTableViewProps) => (
  <section ref={props.tableRef} className={TABLE_CLASS}>
    <SlotContext.Provider value={props.registerSlot}>
      <TopArea snapshot={props.snapshot} cards={props.cards} top={props.top} onNewGame={props.onNewGame} />
      <BottomArea
        snapshot={props.snapshot}
        cards={props.cards}
        actionError={props.actionError}
        rects={props.rects}
        simplified={props.simplified}
      />
    </SlotContext.Provider>
  </section>
);

export const PlayHumanTable = ({ snapshot, actionError, onAction, onChoice, onNewGame }: PlayHumanTableProps) => {
  const cards = usePlayCards(snapshot, onAction, onChoice);
  const layout = useSlotLayout();
  return (
    <PlayTableView
      snapshot={snapshot}
      cards={cards}
      top={topSeat(snapshot, false)}
      tableRef={layout.tableRef}
      registerSlot={layout.registerSlot}
      rects={layout.rects}
      simplified={useSimplifiedCards()}
      actionError={actionError}
      onNewGame={onNewGame}
    />
  );
};
