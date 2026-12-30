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
      <span className="min-w-0 truncate text-[10px] text-text-2 md:text-[11px]">
        {t("play.round.end", { round: snapshot.round })} · {scoreLine(snapshot, t)}
      </span>
      <Button
        className="ml-auto shrink-0 max-md:h-7 max-md:px-2 max-md:text-[11px]"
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
    return <span className="min-w-0 truncate text-[10px] text-ink-red md:text-[11px]">{error}</span>;
  }
  return (
    <span className="min-w-0 truncate text-[11px] text-text-2">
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
    className="max-md:h-7 max-md:px-2 max-md:text-[11px]"
    disabled={disabled}
    title={title}
    onClick={onClick}
  >
    {children}
  </Button>
);

interface ActionButtonsProps {
  cards: PlayCardsApi;
  confirming: boolean;
  disabled: boolean;
  count: number;
  actionName: string;
}

const ActionButtons = ({ cards, confirming, disabled, count, actionName }: ActionButtonsProps) => {
  const t = useT();
  const primary = () => {
    if (confirming) {
      cards.confirmGroup();
      return;
    }
    cards.submit();
  };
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
      <CompactButton disabled={disabled} title={actionName} onClick={primary}>
        {confirming ? t("play.action.confirmGroup") : t("play.action.execute")}
      </CompactButton>
    </div>
  );
};

const ActionControls = ({ cards, actionError }: { cards: PlayCardsApi; actionError: string }) => {
  const t = useT();
  const actionName = cards.actionName === null ? "" : t(ACTIONS[cards.actionName].labelKey);
  const count = cards.lockedIds.length + cards.selectedIds.length;
  const confirming = cards.actionName === "competition" && cards.lockedIds.length === 0;
  const disabled = confirming ? !cards.canConfirm : !cards.ready;
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <CountText count={count} needs={cards.needs} error={actionError} />
      <ActionButtons cards={cards} confirming={confirming} disabled={disabled} count={count} actionName={actionName} />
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
    <div className="flex min-h-7 min-w-0 items-center">
      <span className={actionError === "" ? "truncate text-[11px] text-text-2" : "truncate text-[11px] text-ink-red"}>
        {actionError === "" ? text : actionError}
      </span>
    </div>
  );
};
