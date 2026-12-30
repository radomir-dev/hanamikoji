import { useT } from "@/lib/i18n/use-t.ts";

import { ACTIONS } from "../components/cards.tsx";
import { ActionTiles } from "./play-action-parts.tsx";
import { useActionSelection } from "./play-action.tsx";
import { actionPayload } from "./play-api.ts";
import { ActionBar, PhaseBar } from "./play-control-bars.tsx";
import { PlayHand } from "./play-hand.tsx";
import { PlayLogSummary } from "./play-log-summary.tsx";
import type { PlaySnapshot } from "./types.ts";

type ActionSelection = ReturnType<typeof useActionSelection>;

const SelectionRows = ({
  snapshot,
  active,
  selection,
}: {
  snapshot: PlaySnapshot;
  active: boolean;
  selection: ActionSelection;
}) => (
  <div className="flex flex-col gap-1.5 md:flex-row md:items-center md:justify-center md:gap-5">
    <ActionTiles
      snapshot={snapshot}
      selected={active ? selection.actionName : null}
      disabled={!active}
      onPick={selection.handlePick}
    />
    <PlayHand
      hand={snapshot.hand}
      selected={active ? selection.selected : []}
      competition={active && selection.actionName === "competition"}
      disabled={!active}
      onToggle={selection.handleToggle}
    />
  </div>
);

interface SelectionControlsProps {
  snapshot: PlaySnapshot;
  actionError: string;
  onNextRound: () => void;
  active: boolean;
  selection: ActionSelection;
  actionName: string;
  onSubmit: () => void;
}

const SelectionControls = ({
  snapshot,
  actionError,
  onNextRound,
  active,
  selection,
  actionName,
  onSubmit,
}: SelectionControlsProps) => {
  const ready = active && selection.actionName !== null && selection.selected.length === selection.needs;
  return (
    <div className="mt-1.5 flex flex-col gap-1.5">
      <SelectionRows snapshot={snapshot} active={active} selection={selection} />
      {active ? (
        <ActionBar
          count={selection.selected.length}
          needs={selection.needs}
          actionName={actionName}
          ready={ready}
          error={actionError}
          onClear={selection.handleClear}
          onSubmit={onSubmit}
        />
      ) : (
        <PhaseBar snapshot={snapshot} actionError={actionError} onNextRound={onNextRound} />
      )}
    </div>
  );
};

interface PlayPlayerControlsProps {
  snapshot: PlaySnapshot;
  actionError: string;
  onAction: (action: unknown) => void;
  onNextRound: () => void;
}

const ActivePlayerControls = ({ snapshot, actionError, onAction, onNextRound }: PlayPlayerControlsProps) => {
  const t = useT();
  const selection = useActionSelection(snapshot);
  const active = snapshot.phase === "human_action";
  const handleSubmit = () => {
    if (selection.actionName !== null && selection.selected.length === selection.needs) {
      onAction(actionPayload(selection.actionName, selection.cards));
    }
  };
  const actionName = selection.actionName === null ? "" : t(ACTIONS[selection.actionName].labelKey);
  return (
    <SelectionControls
      snapshot={snapshot}
      actionError={actionError}
      onNextRound={onNextRound}
      active={active}
      selection={selection}
      actionName={actionName}
      onSubmit={handleSubmit}
    />
  );
};

export const PlayPlayerControls = (props: PlayPlayerControlsProps) => {
  const { snapshot } = props;
  if (snapshot.phase === "game_over" || snapshot.phase === "error") {
    return (
      <div className="mt-2">
        <PlayLogSummary snapshot={snapshot} />
      </div>
    );
  }
  return <ActivePlayerControls {...props} />;
};
