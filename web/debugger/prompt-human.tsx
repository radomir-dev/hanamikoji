import { ActionTileArt } from "@/components/artwork/card-art.tsx";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/use-t.ts";
import type { Translate } from "@/lib/i18n/use-t.ts";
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

const NoActionsLeft = () => {
  const t = useT();
  return (
    <>
      <h2>{t("debugger.prompt.turnTitle")}</h2>
      <p className="text-[11.5px] leading-snug text-text-2">{t("debugger.prompt.turnLead")}</p>
      <PromptLead>{t("debugger.prompt.noActionsLead")}</PromptLead>
    </>
  );
};

const PromptHead = ({ needs, selectedCount }: { needs: number; selectedCount: number }) => {
  const t = useT();
  return (
    <div className="flex min-h-[26px] items-center justify-between gap-3 max-md:min-h-0">
      <div className="flex min-w-0 flex-col gap-0.5 max-md:gap-0">
        <h2>{t("debugger.prompt.turnTitle")}</h2>
        <p className="text-[11.5px] leading-snug text-text-2 max-md:hidden">{t("debugger.prompt.turnLead")}</p>
      </div>
      {needs > 0 ? (
        <span className="rounded-full bg-raised px-2.5 py-0.5 font-mono text-xs text-foreground">
          {t("debugger.prompt.count", { selected: selectedCount, needs })}
        </span>
      ) : null}
    </div>
  );
};

const actionTiles = (session: SessionSnapshot, actionName: ActionName | null, t: Translate): ActionTileData[] => {
  const used = new Set(session.used.human);
  const starter = session.match_first_player === 0;
  return ACTION_ORDER.filter(isActionName).map((name, index) => ({
    name,
    index,
    label: t(ACTIONS[name].labelKey),
    disabled: used.has(name) || !session.available_actions.includes(name),
    selected: name === actionName,
    starter,
  }));
};

const ActionTile = ({ tile, onPick }: { tile: ActionTileData; onPick: (name: ActionName) => void }) => (
  <button
    type="button"
    className={cn(
      "block cursor-pointer border-0 bg-transparent p-0 [--tile-w:100px] disabled:cursor-not-allowed max-md:[--tile-w:54px] [&:not(:disabled):hover_.art-tile]:-translate-y-[3px]",
      tile.selected &&
        "[&_.art-tile]:-translate-y-[3px] [&_.art-tile]:outline [&_.art-tile]:outline-[3px] [&_.art-tile]:outline-offset-2 [&_.art-tile]:outline-primary"
    )}
    disabled={tile.disabled}
    aria-pressed={tile.selected}
    aria-label={tile.label}
    title={tile.label}
    onClick={() => {
      onPick(tile.name);
    }}
  >
    <ActionTileArt action={tile.name} starter={tile.starter} used={tile.disabled} label={tile.label} />
  </button>
);

const ActionTabs = ({
  session,
  actionName,
  onPickAction,
}: {
  session: SessionSnapshot;
  actionName: ActionName | null;
  onPickAction: (name: ActionName) => void;
}) => {
  const t = useT();
  return (
    <div className="action-tabs flex flex-wrap gap-2.5 max-md:gap-1.5">
      {actionTiles(session, actionName, t).map((tile) => (
        <ActionTile key={tile.name} tile={tile} onPick={onPickAction} />
      ))}
    </div>
  );
};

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
}) => {
  const t = useT();
  return (
    <PromptActions>
      <Button
        variant="outline"
        className="max-md:h-8 max-md:px-2 max-md:text-xs"
        disabled={!selectedCount}
        onClick={handlers.handleClearSelection}
      >
        {t("common.clear")}
      </Button>
      <Button className="max-md:h-8 max-md:px-2 max-md:text-xs" disabled={!ready} onClick={handlers.handleSubmitAction}>
        {t("common.execute", { action: t(ACTIONS[actionName].labelKey) })}
      </Button>
    </PromptActions>
  );
};

const ActionBody = ({ session, ui, handlers, actionName }: PromptProps & { actionName: ActionName }) => {
  const selected = ui.selectedCards;
  const hidden = isHidden(actionName);
  const needs = hidden ? 0 : ACTIONS[actionName].needs;
  const counts = countCards(session.hands.human);
  return (
    <div className="flex flex-col gap-2.5 max-md:gap-1">
      <div className="flex min-h-[148px] flex-wrap items-center gap-x-4 gap-y-2.5 max-md:min-h-0 max-md:flex-col max-md:items-stretch max-md:gap-1">
        <ActionTabs session={session} actionName={actionName} onPickAction={handlers.handlePickAction} />
        <div className="flex h-[148px] min-w-[224px] flex-1 basis-[224px] items-center justify-start max-md:h-auto max-md:min-h-[38px] max-md:min-w-0 max-md:basis-auto">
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
      <div className="flex min-h-[110px] items-center max-md:min-h-0">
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
