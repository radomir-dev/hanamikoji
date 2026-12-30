import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/use-t.ts";

import { ACTIONS } from "../components/cards.tsx";
import { scoreLine } from "./play-prompts.tsx";
import type { PlaySnapshot } from "./types.ts";
import type { PlayCardsApi } from "./use-play-cards.ts";

const RoundControls = ({ snapshot, onNextRound }: { snapshot: PlaySnapshot; onNextRound: () => void }) => {
  const t = useT();
  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="min-w-0 truncate text-xs text-text-2">
        {t("play.round.end", { round: snapshot.round })} · {scoreLine(snapshot, t)}
      </span>
      <Button
        className="ml-auto h-9 shrink-0 px-2.5 text-xs md:h-10"
        onClick={() => {
          onNextRound();
        }}
      >
        {t("play.round.next")}
      </Button>
    </div>
  );
};

const CountText = ({ count, needs, error }: { count: number; needs: number; error: string }) => {
  if (error !== "") {
    return <span className="min-w-0 truncate text-xs text-ink-red">{error}</span>;
  }
  return (
    <span className="min-w-0 truncate text-xs text-text-2">
      {count}/{needs}
    </span>
  );
};

const CompactButton = ({
  outline,
  disabled,
  title,
  onClick,
  children,
}: {
  outline?: boolean;
  disabled: boolean;
  title?: string;
  onClick: () => void;
  children: string;
}) => (
  <Button
    variant={outline === true ? "outline" : "default"}
    className="h-9 px-2.5 text-xs md:h-10"
    disabled={disabled}
    title={title}
    onClick={onClick}
  >
    {children}
  </Button>
);

interface ActionButtonsProps {
  cards: PlayCardsApi;
  disabled: boolean;
  count: number;
  actionName: string;
}

const ActionButtons = ({ cards, disabled, count, actionName }: ActionButtonsProps) => {
  const t = useT();
  return (
    <div className="ml-auto flex shrink-0 items-center gap-1">
      <CompactButton
        outline
        disabled={count === 0}
        onClick={() => {
          cards.clear();
        }}
      >
        {t("common.clear")}
      </CompactButton>
      <CompactButton
        disabled={disabled}
        title={actionName}
        onClick={() => {
          cards.submit();
        }}
      >
        {t("play.action.execute")}
      </CompactButton>
    </div>
  );
};

const ActionControls = ({ cards, actionError }: { cards: PlayCardsApi; actionError: string }) => {
  const t = useT();
  const actionName = cards.actionName === null ? "" : t(ACTIONS[cards.actionName].labelKey);
  const count = cards.selectedIds.length;
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <CountText count={count} needs={cards.needs} error={actionError} />
      <ActionButtons cards={cards} disabled={!cards.ready} count={count} actionName={actionName} />
    </div>
  );
};

export const PlayControls = ({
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
  if (snapshot.phase === "game_over" || snapshot.phase === "error") {
    return null;
  }
  if (snapshot.phase === "round_end") {
    return <RoundControls snapshot={snapshot} onNextRound={onNextRound} />;
  }
  if (snapshot.phase === "human_action") {
    return <ActionControls cards={cards} actionError={actionError} />;
  }
  const text = snapshot.phase === "human_choice" ? t("play.status.human_choice") : t("play.busy");
  return (
    <div className="flex min-h-8 min-w-0 items-center">
      <span className={actionError === "" ? "truncate text-xs text-text-2" : "truncate text-xs text-ink-red"}>
        {actionError === "" ? text : actionError}
      </span>
    </div>
  );
};
