import type { TableSeat } from "@/components/game-table/types.ts";
import { useT } from "@/lib/i18n/use-t.ts";

import { PlayControls } from "./play-controls.tsx";
import { BotHandStack, HandSlots, ReservedSlots } from "./play-hand-slots.tsx";
import { PlayLogSummary } from "./play-log-summary.tsx";
import { OfferSlots } from "./play-offer-slots.tsx";
import { BotIdentity, HumanIdentity, OfferHeading } from "./play-panel-parts.tsx";
import { TileSlots } from "./play-tile-slots.tsx";
import type { PlaySnapshot } from "./types.ts";
import type { PlayCardsApi } from "./use-play-cards.ts";

const PANEL_CLASS =
  "rounded-[15px] border border-l-4 border-line border-l-primary bg-surface px-2 py-1.5 md:px-3.5 md:py-2";
const BOTTOM_CLASS =
  "rounded-[15px] border border-l-4 border-line border-l-text-2 bg-surface px-2 py-1.5 md:px-3.5 md:py-2";

export const TopPanel = ({ snapshot, top }: { snapshot: PlaySnapshot; top: TableSeat }) => (
  <section className={PANEL_CLASS} aria-label={top.name}>
    <div className="flex items-center justify-between gap-2">
      <BotIdentity top={top} />
      <BotHandStack />
    </div>
    <div className="mt-1 flex items-center justify-between gap-2">
      <ReservedSlots owner="bot" />
      <TileSlots owner="bot" snapshot={snapshot} active={false} selectedAction={null} />
    </div>
  </section>
);

export const OfferStrip = ({ snapshot, cards }: { snapshot: PlaySnapshot; cards: PlayCardsApi }) => (
  <div className="flex min-h-[78px] flex-col items-center justify-center gap-1 md:min-h-[96px]">
    <OfferHeading snapshot={snapshot} />
    <OfferSlots
      snapshot={snapshot}
      onChoice={(index) => {
        cards.chooseOffer(index);
      }}
    />
  </div>
);

const BottomIdentityRow = ({
  snapshot,
  cards,
  actionError,
  onNextRound,
}: {
  snapshot: PlaySnapshot;
  cards: PlayCardsApi;
  actionError: string;
  onNextRound: () => void;
}) => (
  <div className="flex h-9 min-w-0 items-center gap-2 md:h-10">
    <HumanIdentity snapshot={snapshot} />
    <div className="ml-auto min-w-0 flex-1">
      <PlayControls snapshot={snapshot} cards={cards} actionError={actionError} onNextRound={onNextRound} />
    </div>
  </div>
);

const BottomTilesRow = ({ snapshot, cards }: { snapshot: PlaySnapshot; cards: PlayCardsApi }) => (
  <div className="mt-1 flex items-center justify-between gap-2">
    <ReservedSlots owner="human" />
    <TileSlots
      owner="human"
      snapshot={snapshot}
      active={snapshot.phase === "human_action"}
      selectedAction={cards.actionName}
      onPick={(name) => {
        cards.pickAction(name);
      }}
    />
  </div>
);

const BottomHandRow = ({ snapshot, cards }: { snapshot: PlaySnapshot; cards: PlayCardsApi }) => (
  <div className="mt-1">
    <HandSlots
      hand={cards.hand}
      active={snapshot.phase === "human_action"}
      selectedIds={cards.selectedIds}
      onToggle={(id) => {
        cards.toggleCard(id);
      }}
    />
  </div>
);

export const BottomPanel = ({
  snapshot,
  cards,
  actionError,
  onNextRound,
}: {
  snapshot: PlaySnapshot;
  cards: PlayCardsApi;
  actionError: string;
  onNextRound: () => void;
}) => {
  const t = useT();
  const ended = snapshot.phase === "game_over" || snapshot.phase === "error";
  return (
    <section className={BOTTOM_CLASS} aria-label={t("common.you")}>
      {ended ? (
        <PlayLogSummary snapshot={snapshot} />
      ) : (
        <>
          <BottomIdentityRow snapshot={snapshot} cards={cards} actionError={actionError} onNextRound={onNextRound} />
          <BottomTilesRow snapshot={snapshot} cards={cards} />
          <BottomHandRow snapshot={snapshot} cards={cards} />
        </>
      )}
    </section>
  );
};
