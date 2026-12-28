import { ActionTileArt } from "@/components/artwork/card-art.tsx";
import { cn } from "@/lib/utils";

import { ACTIONS, ACTION_ORDER, CardFace } from "../components/cards.tsx";
import type { ActionName, PlaySnapshot } from "./types.ts";

const tileClass = (selected: boolean): string =>
  cn(
    "block cursor-pointer border-0 bg-transparent p-0 [--tile-w:88px] disabled:cursor-not-allowed [&:not(:disabled):hover_.art-tile]:-translate-y-[3px]",
    selected &&
      "[&_.art-tile]:-translate-y-[3px] [&_.art-tile]:outline [&_.art-tile]:outline-[3px] [&_.art-tile]:outline-offset-2 [&_.art-tile]:outline-primary"
  );

interface TileProps {
  name: ActionName;
  selected: boolean;
  disabled: boolean;
  starter: boolean;
  onPick: (name: ActionName) => void;
}

const Tile = ({ name, selected, disabled, starter, onPick }: TileProps) => (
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
    <ActionTileArt action={name} starter={starter} used={disabled} label={ACTIONS[name].label} />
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
    {ACTION_ORDER.map((name) => (
      <Tile
        key={name}
        name={name}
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

const GroupSlot = ({
  card,
  index,
  onRemove,
}: {
  card: number | undefined;
  index: number;
  onRemove: (index: number) => void;
}) =>
  card === undefined ? (
    <span className="h-[54px] w-11 rounded-lg border border-dashed border-line bg-raised" />
  ) : (
    <SelectedSlot
      card={card}
      onRemove={() => {
        onRemove(index);
      }}
    />
  );

const SelectedGroup = ({
  title,
  cards,
  slots,
  offset,
  onRemove,
}: {
  title?: string;
  cards: number[];
  slots: number;
  offset: number;
  onRemove: (index: number) => void;
}) => (
  <div className="flex flex-col gap-1">
    {title === undefined ? null : (
      <span className="text-center text-[9px] font-bold tracking-[0.08em] text-text-2 uppercase">{title}</span>
    )}
    <div className="flex min-h-[54px] items-center gap-1">
      {Array.from({ length: slots }, (_, index) => (
        <GroupSlot key={index} card={cards[index]} index={offset + index} onRemove={onRemove} />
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
      <SelectedGroup title="Grupa A" cards={cards.slice(0, 2)} slots={2} offset={0} onRemove={onRemove} />
      <SelectedGroup title="Grupa B" cards={cards.slice(2, 4)} slots={2} offset={2} onRemove={onRemove} />
    </div>
  ) : (
    <SelectedGroup cards={cards} slots={ACTIONS[action].needs} offset={0} onRemove={onRemove} />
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
        <CardFace card={card} size="lg" />
      </button>
    ))}
  </div>
);
