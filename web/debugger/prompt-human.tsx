import { Button } from "@/components/ui/button";

import { ACTIONS, ACTION_ORDER, cardName } from "../components/cards.tsx";
import { countCards } from "./card-counts.ts";
import { isActionName, resolveAction } from "./debugger-helpers.ts";
import { PoolCard, RemoveSlots } from "./prompt-shared.tsx";
import type { ActionName, Card, DebuggerHandlers, PromptProps, SessionSnapshot } from "./types.ts";

interface ActionTileData {
  name: ActionName;
  index: number;
  label: string;
  disabled: boolean;
  selected: boolean;
}

const isReady = (actionName: ActionName, selected: Card[], needs: number) => {
  const optionalHidden = actionName === "secret" || actionName === "trade_off";
  return selected.length === needs || (optionalHidden && selected.length === 0);
};

const NoActionsLeft = () => (
  <>
    <h2>Tura przeciwnika</h2>
    <p className="prompt-lead">Wszystkie akcje w tej rundzie są już użyte.</p>
  </>
);

const PromptHead = ({ needs, selectedCount }: { needs: number; selectedCount: number }) => (
  <div className="prompt-head">
    <h2>Tura przeciwnika</h2>
    <span className="counter">
      {selectedCount} / {needs} kart
    </span>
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

const GroupBox = ({
  title,
  cards,
  offset,
  onRemove,
}: {
  title: string;
  cards: Card[];
  offset: number;
  onRemove: (index: number) => void;
}) => (
  <div className="group-box">
    <span className="group-title">{title}</span>
    <div className="group-slots">
      <RemoveSlots cards={cards} slots={2} offset={offset} onRemove={onRemove} />
    </div>
  </div>
);

const SelectionBox = ({
  action,
  selected,
  needs,
  onRemove,
}: {
  action: ActionName;
  selected: Card[];
  needs: number;
  onRemove: (index: number) => void;
}) => {
  if (action === "competition") {
    return (
      <div className="comp-groups">
        <GroupBox title="Grupa A" cards={selected.slice(0, 2)} offset={0} onRemove={onRemove} />
        <GroupBox title="Grupa B" cards={selected.slice(2, 4)} offset={2} onRemove={onRemove} />
      </div>
    );
  }
  return (
    <div className="selected-row">
      <RemoveSlots cards={selected} slots={needs} offset={0} onRemove={onRemove} />
    </div>
  );
};

interface ActionPoolProps {
  counts: number[];
  selected: Card[];
  needs: number;
  onAddCard: (card: Card) => void;
}

const ActionPool = ({ counts, selected, needs, onAddCard }: ActionPoolProps) => {
  const picked = countCards(selected);
  return (
    <div className="pool-grid">
      {counts.map((count, card) => {
        if (count === 0) {
          return null;
        }
        const left = count - (picked[card] ?? 0);
        return (
          <PoolCard
            key={card}
            card={card}
            badge={`zostało ${left}`}
            disabled={left <= 0 || selected.length >= needs}
            title={`Dodaj do akcji: ${cardName(card)}`}
            onClick={() => {
              onAddCard(card);
            }}
          />
        );
      })}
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

export const HumanActionPrompt = ({ session, ui, handlers }: PromptProps) => {
  const actionName = resolveAction(session, ui.selectedAction);
  if (!actionName) {
    return <NoActionsLeft />;
  }
  const selected = ui.selectedCards;
  const { needs } = ACTIONS[actionName];
  const counts = countCards(session.hands.human);
  const ready = isReady(actionName, selected, needs);
  const onRemove = handlers.handleRemoveSelected;
  return (
    <>
      <PromptHead needs={needs} selectedCount={selected.length} />
      <div className="action-body">
        <div className="action-top">
          <ActionTabs session={session} actionName={actionName} onPickAction={handlers.handlePickAction} />
          <div className="action-selection">
            <SelectionBox action={actionName} selected={selected} needs={needs} onRemove={onRemove} />
          </div>
        </div>
        <div className="action-deck">
          <ActionPool counts={counts} selected={selected} needs={needs} onAddCard={handlers.handleAddCard} />
        </div>
      </div>
      <ActionButtons actionName={actionName} ready={ready} selectedCount={selected.length} handlers={handlers} />
    </>
  );
};
