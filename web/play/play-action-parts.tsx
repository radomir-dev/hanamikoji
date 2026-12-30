import { ActionTileArt } from "@/components/artwork/card-art.tsx";
import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { ACTIONS, ACTION_ORDER } from "../components/cards.tsx";
import type { ActionName, PlaySnapshot } from "./types.ts";

const tileClass = (selected: boolean): string =>
  cn(
    "block cursor-pointer border-0 bg-transparent p-0 [--tile-w:88px] disabled:cursor-not-allowed max-md:[--tile-w:clamp(64px,19vw,88px)] [&:not(:disabled):hover_.art-tile]:-translate-y-[3px]",
    selected &&
      "[&_.art-tile]:-translate-y-[3px] [&_.art-tile]:outline [&_.art-tile]:outline-[3px] [&_.art-tile]:outline-offset-2 [&_.art-tile]:outline-primary"
  );

interface TileProps {
  name: ActionName;
  selected: boolean;
  used: boolean;
  disabled: boolean;
  starter: boolean;
  onPick: (name: ActionName) => void;
}

const Tile = ({ name, selected, used, disabled, starter, onPick }: TileProps) => {
  const t = useT();
  const label = t(ACTIONS[name].labelKey);
  return (
    <button
      type="button"
      className={tileClass(selected)}
      disabled={disabled}
      aria-pressed={selected}
      aria-label={label}
      title={label}
      onClick={() => {
        onPick(name);
      }}
    >
      <ActionTileArt action={name} starter={starter} used={used} label={label} />
    </button>
  );
};

export const ActionTiles = ({
  snapshot,
  selected,
  disabled = false,
  onPick,
}: {
  snapshot: PlaySnapshot;
  selected: ActionName | null;
  disabled?: boolean;
  onPick: (name: ActionName) => void;
}) => (
  <div className="action-tabs flex flex-nowrap gap-2.5 max-md:gap-1.5">
    {ACTION_ORDER.map((name) => {
      const used = !snapshot.available_actions.includes(name);
      return (
        <Tile
          key={name}
          name={name}
          selected={selected === name}
          used={used}
          disabled={disabled || used}
          starter={snapshot.match_first_player === 0}
          onPick={onPick}
        />
      );
    })}
  </div>
);
