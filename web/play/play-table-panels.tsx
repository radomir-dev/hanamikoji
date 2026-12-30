import type { TableSeat } from "@/components/game-table/types.ts";
import { useT } from "@/lib/i18n/use-t.ts";

import { PlayControls } from "./play-controls.tsx";
import { HandSlots, PlayedSlots } from "./play-hand-slots.tsx";
import { PlayLogSummary } from "./play-log-summary.tsx";
import { OfferSlots } from "./play-offer-slots.tsx";
import { BotIdentity, HumanIdentity, OfferHeading } from "./play-panel-parts.tsx";
import { TileSlots } from "./play-tile-slots.tsx";
import type { PlaySnapshot } from "./types.ts";
import type { PlayCardsApi } from "./use-play-cards.ts";

const BotHandRow = ({ snapshot, cards }: { snapshot: PlaySnapshot; cards: PlayCardsApi }) => (
  <div className="flex items-end gap-2 md:justify-center md:gap-3">
    <PlayedSlots owner="bot" snapshot={snapshot} />
    <div className="ml-auto md:ml-0">
      <HandSlots
        owner="bot"
        hand={cards.pieces.filter((card) => card.zone === "bot-hand")}
        active={false}
        selectedIds={[]}
      />
    </div>
  </div>
);

export const TopPanel = ({ snapshot, top, cards }: { snapshot: PlaySnapshot; top: TableSeat; cards: PlayCardsApi }) => (
  <section
    className="rounded-[15px] border border-l-4 border-line border-l-primary bg-surface px-2 py-1.5 md:px-3.5 md:py-2"
    aria-label={top.name}
  >
    <BotHandRow snapshot={snapshot} cards={cards} />
    <div className="mt-1">
      <TileSlots owner="bot" snapshot={snapshot} active={false} selectedAction={null} />
    </div>
    <div className="mt-1">
      <BotIdentity top={top} />
    </div>
    <div className="mt-1 flex min-h-[62px] flex-col items-center justify-center gap-0.5 md:min-h-[76px]">
      <OfferHeading snapshot={snapshot} />
      <OfferSlots
        snapshot={snapshot}
        onChoice={(index) => {
          cards.chooseOffer(index);
        }}
      />
    </div>
  </section>
);

const BottomIdentityRow = ({ snapshot, cards, actionError, onNextRound }: BottomActiveProps) => (
  <div className="flex min-w-0 items-center gap-2">
    <HumanIdentity snapshot={snapshot} />
    <div className="ml-auto min-w-0 flex-1">
      <PlayControls snapshot={snapshot} cards={cards} actionError={actionError} onNextRound={onNextRound} />
    </div>
  </div>
);

const BottomTilesRow = ({ snapshot, cards }: { snapshot: PlaySnapshot; cards: PlayCardsApi }) => (
  <div className="mt-1">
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
  <div className="mt-1 flex items-end gap-2 md:justify-center md:gap-3">
    <PlayedSlots owner="human" snapshot={snapshot} />
    <div className="ml-auto md:ml-0">
      <HandSlots
        owner="human"
        hand={cards.hand}
        active={snapshot.phase === "human_action"}
        selectedIds={[...cards.lockedIds, ...cards.selectedIds]}
        onToggle={(id) => {
          cards.toggleCard(id);
        }}
      />
    </div>
  </div>
);

interface BottomActiveProps {
  snapshot: PlaySnapshot;
  cards: PlayCardsApi;
  actionError: string;
  onNextRound: () => void;
}

const BottomActive = (props: BottomActiveProps) => (
  <>
    <BottomIdentityRow {...props} />
    <BottomTilesRow snapshot={props.snapshot} cards={props.cards} />
    <BottomHandRow snapshot={props.snapshot} cards={props.cards} />
  </>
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
    <section
      className="rounded-[15px] border border-l-4 border-line border-l-text-2 bg-surface px-2 py-1.5 md:px-3.5 md:py-2"
      aria-label={t("common.you")}
    >
      {ended ? (
        <PlayLogSummary snapshot={snapshot} />
      ) : (
        <BottomActive snapshot={snapshot} cards={cards} actionError={actionError} onNextRound={onNextRound} />
      )}
    </section>
  );
};
