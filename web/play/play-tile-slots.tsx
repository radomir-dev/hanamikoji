import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { ACTIONS, ACTION_ORDER } from "../components/cards.tsx";
import { SlotBox, SlotButton, TILE_SLOT } from "./play-slot-primitives.tsx";
import type { ActionName, PlaySnapshot } from "./types.ts";

interface TileSlotItemProps {
  owner: "human" | "bot";
  name: ActionName;
  snapshot: PlaySnapshot;
  active: boolean;
  selectedAction: ActionName | null;
  onPick?: (name: ActionName) => void;
}

const TileSlotItem = (props: TileSlotItemProps) => {
  const { owner, name, snapshot, active, selectedAction, onPick } = props;
  const t = useT();
  const id = `${owner}-tile-${name}`;
  const label = t(ACTIONS[name].labelKey);
  if (owner === "bot") {
    return <SlotBox id={id} className={TILE_SLOT} />;
  }
  const disabled = !active || !snapshot.available_actions.includes(name) || onPick === undefined;
  return (
    <SlotButton
      id={id}
      className={cn(TILE_SLOT, !disabled && "cursor-pointer")}
      label={label}
      disabled={disabled}
      pressed={selectedAction === name}
      onClick={
        onPick === undefined
          ? undefined
          : () => {
              onPick(name);
            }
      }
    />
  );
};

export const TileSlots = ({
  owner,
  snapshot,
  active,
  selectedAction,
  onPick,
}: {
  owner: "human" | "bot";
  snapshot: PlaySnapshot;
  active: boolean;
  selectedAction: ActionName | null;
  onPick?: (name: ActionName) => void;
}) => (
  <div className="flex items-center justify-center gap-1 md:gap-2.5 short:grid short:grid-cols-2 short:gap-1">
    {ACTION_ORDER.map((name) => (
      <TileSlotItem
        key={name}
        owner={owner}
        name={name}
        snapshot={snapshot}
        active={active}
        selectedAction={selectedAction}
        onPick={onPick}
      />
    ))}
  </div>
);
