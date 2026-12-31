import type { TableSeat } from "@/components/game-table/types.ts";
import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { PlayControls } from "./play-controls.tsx";
import { BotHandStack, HandSlots, ReservedSlots } from "./play-hand-slots.tsx";
import { PlayLogSummary } from "./play-log-summary.tsx";
import { OfferSlots } from "./play-offer-slots.tsx";
import { BotIdentity, HumanIdentity, OfferHeading } from "./play-panel-parts.tsx";
import { TileSlots } from "./play-tile-slots.tsx";
import type { PlaySnapshot } from "./types.ts";
import type { PlayCardsApi } from "./use-play-cards.ts";

const PANEL_CLASS =
  "rounded-[15px] border border-l-4 border-line border-l-primary bg-surface px-2 py-1.5 md:px-3.5 md:py-2 short:flex short:min-h-0 short:flex-col short:justify-between short:overflow-hidden short:p-1.5 short:[grid-area:top]";
const BOTTOM_CLASS =
  "rounded-[15px] border border-l-4 border-line border-l-text-2 bg-surface px-2 py-1.5 md:px-3.5 md:py-2 short:flex short:min-h-0 short:flex-col short:gap-1 short:overflow-hidden short:p-1.5 short:[grid-area:bottom]";

export const TopPanel = ({ snapshot, top }: { snapshot: PlaySnapshot; top: TableSeat }) => (
  <section className={PANEL_CLASS} aria-label={top.name}>
    <div className="flex items-center justify-between gap-2 short:flex-col short:items-center short:gap-1">
      <BotIdentity top={top} />
      <BotHandStack />
    </div>
    <div className="mt-1 flex items-center justify-between gap-2 short:mt-0 short:flex-col-reverse short:items-center short:gap-1.5">
      <ReservedSlots owner="bot" />
      <TileSlots owner="bot" snapshot={snapshot} active={false} selectedAction={null} />
    </div>
  </section>
);

const LiveOffer = ({ snapshot, cards }: { snapshot: PlaySnapshot; cards: PlayCardsApi }) => (
  <>
    <OfferHeading snapshot={snapshot} />
    <OfferSlots
      key={snapshot.pending === null ? "none" : `${snapshot.pending.kind}-${snapshot.round}-${snapshot.turns_taken}`}
      snapshot={snapshot}
      onChoice={(index) => {
        cards.chooseOffer(index);
      }}
    />
  </>
);

const RoundEndHeading = ({ snapshot }: { snapshot: PlaySnapshot }) => {
  const t = useT();
  return (
    <strong className="text-[13px] leading-none font-bold text-primary">
      {t("play.round.end", { round: snapshot.round })}
    </strong>
  );
};

const StripContent = ({
  snapshot,
  cards,
  onNewGame,
}: {
  snapshot: PlaySnapshot;
  cards: PlayCardsApi;
  onNewGame: () => void;
}) => {
  if (snapshot.phase === "game_over" || snapshot.phase === "error") {
    return <PlayLogSummary snapshot={snapshot} onNewGame={onNewGame} compact />;
  }
  if (snapshot.phase === "round_end") {
    return <RoundEndHeading snapshot={snapshot} />;
  }
  return <LiveOffer snapshot={snapshot} cards={cards} />;
};

export const OfferStrip = ({
  snapshot,
  cards,
  onNewGame,
}: {
  snapshot: PlaySnapshot;
  cards: PlayCardsApi;
  onNewGame: () => void;
}) => {
  const ended = snapshot.phase === "game_over" || snapshot.phase === "error";
  return (
    <div
      className={cn(
        "flex min-h-[78px] flex-col items-center justify-center gap-1 md:min-h-[96px] short:[grid-area:offer]",
        !ended && "short:h-10 short:min-h-0 short:flex-row short:gap-1.5 short:py-0"
      )}
    >
      <StripContent snapshot={snapshot} cards={cards} onNewGame={onNewGame} />
    </div>
  );
};

const BottomIdentityRow = ({
  snapshot,
  cards,
  actionError,
}: {
  snapshot: PlaySnapshot;
  cards: PlayCardsApi;
  actionError: string;
}) => (
  <div className="flex h-9 min-w-0 items-center gap-2 md:h-10 short:h-7 short:gap-1">
    <HumanIdentity snapshot={snapshot} />
    <div className="ml-auto min-w-0 flex-1">
      <PlayControls snapshot={snapshot} cards={cards} actionError={actionError} />
    </div>
  </div>
);

const BottomTilesRow = ({ snapshot, cards }: { snapshot: PlaySnapshot; cards: PlayCardsApi }) => (
  <div className="mt-1 flex items-center justify-between gap-2 short:mt-0 short:shrink-0 short:justify-start short:gap-1.5">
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
  <div className="mt-1 short:mt-0 short:min-w-0 short:flex-1">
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
}: {
  snapshot: PlaySnapshot;
  cards: PlayCardsApi;
  actionError: string;
}) => {
  const t = useT();
  const ended = snapshot.phase === "game_over" || snapshot.phase === "error";
  return (
    <section className={BOTTOM_CLASS} aria-label={t("common.you")}>
      <BottomIdentityRow snapshot={snapshot} cards={cards} actionError={actionError} />
      {ended ? null : (
        <div className="short:flex short:items-center short:gap-2">
          <BottomTilesRow snapshot={snapshot} cards={cards} />
          <BottomHandRow snapshot={snapshot} cards={cards} />
        </div>
      )}
    </section>
  );
};
