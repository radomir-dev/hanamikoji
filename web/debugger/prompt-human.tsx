import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { ACTIONS, ACTION_ORDER } from "../components/cards.tsx";
import { ActionPool, SelectionBox } from "./action-selection.tsx";
import { countCards } from "./card-counts.ts";
import { isActionName, resolveAction } from "./debugger-helpers.ts";
import type { ActionName, DebuggerHandlers, PromptProps, SessionSnapshot } from "./types.ts";
import { PromptActions, PromptLead } from "./ui.tsx";

interface ActionTileData {
  name: ActionName;
  index: number;
  label: string;
  disabled: boolean;
  selected: boolean;
  starter: boolean;
}

const isHidden = (actionName: ActionName) => actionName === "secret" || actionName === "trade_off";

const NoActionsLeft = () => (
  <>
    <h2>Tura przeciwnika</h2>
    <PromptLead>Wszystkie akcje w tej rundzie są już użyte.</PromptLead>
  </>
);

const PromptHead = ({ needs, selectedCount }: { needs: number; selectedCount: number }) => (
  <div className="flex min-h-[26px] items-center justify-between gap-3">
    <h2>Tura przeciwnika</h2>
    {needs > 0 ? (
      <span className="rounded-full bg-raised px-2.5 py-0.5 font-mono text-xs text-foreground">
        {selectedCount} / {needs} kart
      </span>
    ) : null}
  </div>
);

const actionTiles = (session: SessionSnapshot, actionName: ActionName | null): ActionTileData[] => {
  const used = new Set(session.used.human);
  const starter = session.match_first_player === 0;
  return ACTION_ORDER.filter(isActionName).map((name, index) => ({
    name,
    index,
    label: ACTIONS[name].label,
    disabled: used.has(name) || !session.available_actions.includes(name),
    selected: name === actionName,
    starter,
  }));
};

const ActionTile = ({ tile, onPick }: { tile: ActionTileData; onPick: (name: ActionName) => void }) => {
  const tileAction = tile.name === "trade_off" ? "discard" : tile.name;
  return (
    <button
      type="button"
      className={cn(
        "block cursor-pointer border-0 bg-transparent p-0 [--tile-w:64px] disabled:cursor-not-allowed [&:not(:disabled):hover_.tile]:-translate-y-[3px]",
        tile.selected &&
          "[&_.tile]:-translate-y-[3px] [&_.tile]:outline [&_.tile]:outline-[3px] [&_.tile]:outline-offset-2 [&_.tile]:outline-primary"
      )}
      disabled={tile.disabled}
      aria-pressed={tile.selected}
      aria-label={tile.label}
      title={tile.label}
      onClick={() => {
        onPick(tile.name);
      }}
    >
      <span className="tile" data-action={tileAction} data-starter={tile.starter} data-used={tile.disabled}>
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
  <div className="action-tabs flex flex-wrap gap-2.5">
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
  <PromptActions>
    <Button variant="outline" disabled={!selectedCount} onClick={handlers.handleClearSelection}>
      Wyczyść
    </Button>
    <Button disabled={!ready} onClick={handlers.handleSubmitAction}>
      Wykonaj: {ACTIONS[actionName].label}
    </Button>
  </PromptActions>
);

const ActionBody = ({ session, ui, handlers, actionName }: PromptProps & { actionName: ActionName }) => {
  const selected = ui.selectedCards;
  const hidden = isHidden(actionName);
  const needs = hidden ? 0 : ACTIONS[actionName].needs;
  const counts = countCards(session.hands.human);
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex min-h-[148px] flex-wrap items-center gap-x-4 gap-y-2.5">
        <ActionTabs session={session} actionName={actionName} onPickAction={handlers.handlePickAction} />
        <div className="flex h-[148px] min-w-[224px] flex-1 basis-[224px] items-center justify-start">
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
      <div className="flex min-h-24 items-center">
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
