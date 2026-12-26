import { ACTIONS, ACTION_ORDER, cardName } from "../components/cards.jsx";
import { countCards } from "./cardCounts.js";
import { PoolCard, RemoveSlots } from "./PromptShared.jsx";

function resolveAction(session, ui) {
  const allowed = session.available_actions;
  if (ACTIONS[ui.selectedAction] && allowed.includes(ui.selectedAction)) {
    return ui.selectedAction;
  }
  return ACTION_ORDER.find((name) => allowed.includes(name)) || null;
}

function isReady(actionName, selected, needs) {
  const optionalHidden = actionName === "secret" || actionName === "trade_off";
  return selected.length === needs || (optionalHidden && selected.length === 0);
}

function NoActionsLeft() {
  return (
    <>
      <h2>Tura przeciwnika</h2>
      <p className="prompt-lead">Wszystkie akcje w tej rundzie są już użyte.</p>
    </>
  );
}

function PromptHead({ needs, selectedCount }) {
  return (
    <div className="prompt-head">
      <h2>Tura przeciwnika</h2>
      <span className="counter">
        {selectedCount} / {needs} kart
      </span>
    </div>
  );
}

function actionTiles(session, actionName) {
  const used = new Set(session.used.human);
  return ACTION_ORDER.map((name, index) => ({
    name,
    index,
    label: ACTIONS[name].label,
    disabled: used.has(name) || !session.available_actions.includes(name),
    selected: name === actionName,
  }));
}

function ActionTile({ tile, onPick }) {
  const tileAction = tile.name === "trade_off" ? "discard" : tile.name;
  return (
    <button
      type="button"
      className={`action-tile${tile.selected ? " active" : ""}`}
      disabled={tile.disabled}
      aria-pressed={tile.selected}
      aria-label={tile.label}
      title={tile.label}
      onClick={() => onPick(tile.name)}
    >
      <span className="tile" data-action={tileAction} data-player="opp" data-used={tile.disabled}>
        <b>{tile.index + 1}</b>
      </span>
    </button>
  );
}

function ActionTabs({ session, actionName, onPickAction }) {
  return (
    <div className="action-tabs">
      {actionTiles(session, actionName).map((tile) => (
        <ActionTile key={tile.name} tile={tile} onPick={onPickAction} />
      ))}
    </div>
  );
}

function GroupBox({ title, cards, offset, onRemove }) {
  return (
    <div className="group-box">
      <span className="group-title">{title}</span>
      <div className="group-slots">
        <RemoveSlots cards={cards} slots={2} offset={offset} onRemove={onRemove} />
      </div>
    </div>
  );
}

function SelectionBox({ action, selected, needs, onRemove }) {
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
}

function ActionPool({ counts, selected, needs, onAddCard }) {
  const picked = countCards(selected);
  return (
    <div className="pool-grid">
      {counts.map((count, card) => {
        if (count === 0) {
          return null;
        }
        const left = count - picked[card];
        const disabled = left <= 0 || selected.length >= needs;
        return (
          <PoolCard
            key={card}
            card={card}
            badge={`zostało ${left}`}
            disabled={disabled}
            title={`Dodaj do akcji: ${cardName(card)}`}
            onClick={() => onAddCard(card)}
          />
        );
      })}
    </div>
  );
}

function ActionButtons({ actionName, ready, selectedCount, handlers }) {
  return (
    <div className="prompt-actions">
      <button type="button" className="ghost" disabled={!selectedCount} onClick={handlers.onClearSelection}>
        Wyczyść
      </button>
      <button type="button" className="primary" disabled={!ready} onClick={handlers.onSubmitAction}>
        Wykonaj: {ACTIONS[actionName].label}
      </button>
    </div>
  );
}

export function HumanActionPrompt({ session, ui, handlers }) {
  const actionName = resolveAction(session, ui);
  if (!actionName) {
    return <NoActionsLeft />;
  }
  const selected = ui.selectedCards;
  const { needs } = ACTIONS[actionName];
  const counts = countCards(session.hands.human);
  const ready = isReady(actionName, selected, needs);
  return (
    <>
      <PromptHead needs={needs} selectedCount={selected.length} />
      <div className="action-body">
        <div className="action-top">
          <ActionTabs session={session} actionName={actionName} onPickAction={handlers.onPickAction} />
          <div className="action-selection">
            <SelectionBox action={actionName} selected={selected} needs={needs} onRemove={handlers.onRemoveSelected} />
          </div>
        </div>
        <div className="action-deck">
          <ActionPool counts={counts} selected={selected} needs={needs} onAddCard={handlers.onAddCard} />
        </div>
      </div>
      <ActionButtons actionName={actionName} ready={ready} selectedCount={selected.length} handlers={handlers} />
    </>
  );
}
