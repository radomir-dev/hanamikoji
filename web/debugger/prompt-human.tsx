import { Button } from "@/components/ui/button";

import { ACTIONS, ACTION_ORDER } from "../components/cards.tsx";
import { ActionPool, SelectionBox } from "./action-selection.tsx";
import { countCards } from "./card-counts.ts";
import { isActionName, resolveAction } from "./debugger-helpers.ts";
import type { ActionName, DebuggerHandlers, PromptProps, SessionSnapshot } from "./types.ts";

interface ActionTileData {
  name: ActionName;
  index: number;
  label: string;
  disabled: boolean;
  selected: boolean;
}

const isHidden = (actionName: ActionName) => actionName === "secret" || actionName === "trade_off";

const NoActionsLeft = () => (
  <>
    <h2>Tura przeciwnika</h2>
    <p className="prompt-lead">Wszystkie akcje w tej rundzie są już użyte.</p>
  </>
);

const PromptHead = ({ needs, selectedCount }: { needs: number; selectedCount: number }) => (
  <div className="prompt-head">
    <h2>Tura przeciwnika</h2>
    {needs > 0 ? (
      <span className="counter">
        {selectedCount} / {needs} kart
      </span>
    ) : null}
  </div>
);

const actionTiles = (session: SessionSnapshot, actionName: ActionName | null): ActionTileData[] => {
  const used = new Set(session.used.human);
  return ACTION_ORDER.filter(isActionName).map((name, index) => ({
    name,
    index,
    label: ACTIONS[name].label,
    disabled: used.has(name) || !session.available_actions.includes(name),
    selected: name === actionName,
  }));
};

const ActionTile = ({ tile, onPick }: { tile: ActionTileData; onPick: (name: ActionName) => void }) => {
  const tileAction = tile.name === "trade_off" ? "discard" : tile.name;
  return (
    <button
      type="button"
      className={`action-tile${tile.selected ? " active" : ""}`}
      disabled={tile.disabled}
      aria-pressed={tile.selected}
      aria-label={tile.label}
      title={tile.label}
      onClick={() => {
        onPick(tile.name);
      }}
    >
      <span className="tile" data-action={tileAction} data-player="opp" data-used={tile.disabled}>
        <b>{tile.index + 1}</b>
      </span>
    </button>
  );
};

const ActionTabs = ({
  session,
  actionName,
  onPickAction,
}: {
  session: SessionSnapshot;
  actionName: ActionName | null;
  onPickAction: (name: ActionName) => void;
}) => (
  <div className="action-tabs">
    {actionTiles(session, actionName).map((tile) => (
      <ActionTile key={tile.name} tile={tile} onPick={onPickAction} />
    ))}
  </div>
);

const ActionButtons = ({
  actionName,
  ready,
  selectedCount,
  handlers,
}: {
  actionName: ActionName;
  ready: boolean;
  selectedCount: number;
  handlers: DebuggerHandlers;
}) => (
  <div className="prompt-actions">
    <Button variant="outline" disabled={!selectedCount} onClick={handlers.handleClearSelection}>
      Wyczyść
    </Button>
    <Button disabled={!ready} onClick={handlers.handleSubmitAction}>
      Wykonaj: {ACTIONS[actionName].label}
    </Button>
  </div>
);

const ActionBody = ({ session, ui, handlers, actionName }: PromptProps & { actionName: ActionName }) => {
  const selected = ui.selectedCards;
  const hidden = isHidden(actionName);
  const needs = hidden ? 0 : ACTIONS[actionName].needs;
  const counts = countCards(session.hands.human);
  return (
    <div className="action-body">
      <div className="action-top">
        <ActionTabs session={session} actionName={actionName} onPickAction={handlers.handlePickAction} />
        <div className="action-selection">
          {hidden ? null : (
            <SelectionBox
              action={actionName}
              selected={selected}
              needs={needs}
              onRemove={handlers.handleRemoveSelected}
            />
          )}
        </div>
      </div>
      <div className="action-deck">
        {hidden ? null : (
          <ActionPool counts={counts} selected={selected} needs={needs} onAddCard={handlers.handleAddCard} />
        )}
      </div>
    </div>
  );
};

export const HumanActionPrompt = ({ session, ui, handlers }: PromptProps) => {
  const actionName = resolveAction(session, ui.selectedAction);
  if (!actionName) {
    return <NoActionsLeft />;
  }
  const selected = ui.selectedCards;
  const needs = isHidden(actionName) ? 0 : ACTIONS[actionName].needs;
  return (
    <>
      <PromptHead needs={needs} selectedCount={selected.length} />
      <ActionBody session={session} ui={ui} handlers={handlers} actionName={actionName} />
      <ActionButtons
        actionName={actionName}
        ready={selected.length === needs}
        selectedCount={selected.length}
        handlers={handlers}
      />
    </>
  );
};
