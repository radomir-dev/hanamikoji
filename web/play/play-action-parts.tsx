import { cn } from "@/lib/utils";

import { ACTIONS, ACTION_ORDER, CardFace } from "../components/cards.tsx";
import type { ActionName, PlaySnapshot } from "./types.ts";

const tileClass = (selected: boolean): string =>
  cn(
    "block cursor-pointer border-0 bg-transparent p-0 [--tile-w:64px] disabled:cursor-not-allowed [&:not(:disabled):hover_.tile]:-translate-y-[3px]",
    selected &&
      "[&_.tile]:-translate-y-[3px] [&_.tile]:outline [&_.tile]:outline-[3px] [&_.tile]:outline-offset-2 [&_.tile]:outline-primary"
  );

interface TileProps {
  name: ActionName;
  index: number;
  selected: boolean;
  disabled: boolean;
  starter: boolean;
  onPick: (name: ActionName) => void;
}

const Tile = ({ name, index, selected, disabled, starter, onPick }: TileProps) => (
  <button
    type="button"
    className={tileClass(selected)}
    disabled={disabled}
    aria-pressed={selected}
    aria-label={ACTIONS[name].label}
    title={ACTIONS[name].label}
    onClick={() => {
      onPick(name);
    }}
  >
    <span
      className="tile"
      data-action={name === "trade_off" ? "discard" : name}
      data-starter={starter}
      data-used={disabled}
    >
      <b>{index + 1}</b>
    </span>
  </button>
);

export const ActionTiles = ({
  snapshot,
  selected,
  onPick,
}: {
  snapshot: PlaySnapshot;
  selected: ActionName | null;
  onPick: (name: ActionName) => void;
}) => (
  <div className="action-tabs flex flex-wrap gap-2.5">
    {ACTION_ORDER.map((name, index) => (
      <Tile
        key={name}
        name={name}
        index={index}
        selected={selected === name}
        disabled={!snapshot.available_actions.includes(name)}
        starter={snapshot.match_first_player === 0}
        onPick={onPick}
      />
    ))}
  </div>
);

const SelectedSlot = ({ card, onRemove }: { card: number; onRemove: () => void }) => (
  <button
    type="button"
    className="relative inline-flex h-[54px] w-11 items-center justify-center rounded-lg border border-line bg-surface p-0 hover:border-ink-red"
    title="Usuń kartę"
    onClick={onRemove}
  >
    <CardFace card={card} size="sm" />
    <span className="absolute -top-1.5 -right-1.5 grid size-[18px] place-items-center rounded-full bg-foreground text-xs leading-none text-surface">
      ×
    </span>
  </button>
);

const SelectedGroup = ({
  title,
  cards,
  offset,
  onRemove,
}: {
  title?: string;
  cards: number[];
  offset: number;
  onRemove: (index: number) => void;
}) => (
  <div className="flex flex-col gap-1">
    {title === undefined ? null : (
      <span className="text-center text-[9px] font-bold tracking-[0.08em] text-text-2 uppercase">{title}</span>
    )}
    <div className="flex min-h-[54px] items-center gap-1">
      {cards.map((card, index) => (
        <SelectedSlot
          key={`${offset + index}-${card}`}
          card={card}
          onRemove={() => {
            onRemove(offset + index);
          }}
        />
      ))}
    </div>
  </div>
);

export const Selection = ({
  action,
  cards,
  onRemove,
}: {
  action: ActionName;
  cards: number[];
  onRemove: (index: number) => void;
}) =>
  action === "competition" ? (
    <div className="flex items-start gap-3">
      <SelectedGroup title="Grupa A" cards={cards.slice(0, 2)} offset={0} onRemove={onRemove} />
      <SelectedGroup title="Grupa B" cards={cards.slice(2, 4)} offset={2} onRemove={onRemove} />
    </div>
  ) : (
    <SelectedGroup cards={cards} offset={0} onRemove={onRemove} />
  );

export const HandRow = ({
  hand,
  selected,
  onToggle,
}: {
  hand: number[];
  selected: number[];
  onToggle: (index: number) => void;
}) => (
  <div className="flex flex-wrap items-end gap-1.5">
    {hand.map((card, index) => (
      <button
        key={`${index}-${card}`}
        type="button"
        className={cn(
          "pick-card rounded-lg p-0 transition-transform hover:-translate-y-1",
          selected.includes(index) && "-translate-y-1 outline outline-[3px] outline-offset-2 outline-primary"
        )}
        title="Wybierz kartę"
        aria-pressed={selected.includes(index)}
        onClick={() => {
          onToggle(index);
        }}
      >
        <CardFace card={card} size="md" />
      </button>
    ))}
  </div>
);
