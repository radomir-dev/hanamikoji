import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/use-t.ts";

import { ACTIONS, ACTION_ORDER } from "../components/cards.tsx";
import { ActionTiles, HandRow, Selection } from "./play-action-parts.tsx";
import { actionPayload } from "./play-api.ts";
import type { ActionName, PlaySnapshot } from "./types.ts";

const toggleIndex = (current: number[], index: number, needs: number): number[] => {
  if (current.includes(index)) {
    return current.filter((item) => item !== index);
  }
  if (needs === 1) {
    return [index];
  }
  if (current.length >= needs) {
    return current;
  }
  return [...current, index];
};

const firstAvailable = (snapshot: PlaySnapshot): ActionName | null =>
  ACTION_ORDER.find((name) => snapshot.available_actions.includes(name)) ?? null;

const preselected = (snapshot: PlaySnapshot, name: ActionName | null): number[] => {
  if (name === null || name === "competition" || snapshot.hand.length !== ACTIONS[name].needs) {
    return [];
  }
  return snapshot.hand.map((_, index) => index);
};

export const useActionSelection = (snapshot: PlaySnapshot) => {
  const [actionName, setActionName] = useState<ActionName | null>(firstAvailable(snapshot));
  const [selected, setSelected] = useState<number[]>(() => preselected(snapshot, firstAvailable(snapshot)));
  const needs = actionName === null ? 0 : ACTIONS[actionName].needs;
  const cards = selected.map((index) => snapshot.hand[index]).filter((card): card is number => card !== undefined);
  const handleToggle = (index: number) => {
    setSelected((current) => toggleIndex(current, index, needs));
  };
  const handleRemove = (index: number) => {
    setSelected((current) => current.filter((_, position) => position !== index));
  };
  const handlePick = (name: ActionName) => {
    setActionName(name);
    setSelected(preselected(snapshot, name));
  };
  const handleClear = () => {
    setSelected([]);
  };
  return { actionName, selected, needs, cards, handleToggle, handleRemove, handlePick, handleClear };
};

const PromptHead = ({ needs, count }: { needs: number; count: number }) => {
  const t = useT();
  return (
    <div className="flex min-h-[26px] items-center justify-between gap-3">
      <h2 className="font-serif text-xl leading-tight font-semibold">{t("play.action.turn")}</h2>
      {needs > 0 ? (
        <span className="inline-flex items-center justify-center rounded-full bg-raised px-2.5 py-[3px] font-mono text-xs leading-none text-foreground">
          {t("play.action.count", { count, needs })}
        </span>
      ) : null}
    </div>
  );
};

const PromptActions = ({
  actionName,
  ready,
  hasSelected,
  onClear,
  onSubmit,
}: {
  actionName: ActionName | null;
  ready: boolean;
  hasSelected: boolean;
  onClear: () => void;
  onSubmit: () => void;
}) => {
  const t = useT();
  return (
    <div className="mt-auto flex min-h-10 items-center justify-end gap-2.5 pt-1 max-md:min-h-7 max-md:pt-0">
      <Button
        variant="outline"
        className="max-md:h-7 max-md:px-2 max-md:text-xs"
        disabled={!hasSelected}
        onClick={onClear}
      >
        {t("common.clear")}
      </Button>
      <Button className="max-md:h-7 max-md:px-2 max-md:text-xs" disabled={!ready} onClick={onSubmit}>
        {t("common.execute", { action: actionName === null ? "" : t(ACTIONS[actionName].labelKey) })}
      </Button>
    </div>
  );
};

interface PlayActionPromptProps {
  snapshot: PlaySnapshot;
  onSubmit: (action: unknown) => void;
}

export const PlayActionPrompt = ({ snapshot, onSubmit }: PlayActionPromptProps) => {
  const sel = useActionSelection(snapshot);
  const ready = sel.actionName !== null && sel.selected.length === sel.needs;
  const handleSubmit = () => {
    if (sel.actionName !== null && ready) {
      onSubmit(actionPayload(sel.actionName, sel.cards));
    }
  };
  return (
    <div className="flex flex-1 flex-col gap-2.5 max-md:min-h-0 max-md:gap-1">
      <PromptHead needs={sel.needs} count={sel.selected.length} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 max-md:flex-col max-md:items-stretch max-md:gap-1">
        <ActionTiles snapshot={snapshot} selected={sel.actionName} onPick={sel.handlePick} />
        {sel.actionName === null ? null : (
          <Selection action={sel.actionName} cards={sel.cards} onRemove={sel.handleRemove} />
        )}
      </div>
      <div className="flex min-h-24 items-center max-md:mt-auto max-md:min-h-0 max-md:flex-none">
        <HandRow hand={snapshot.hand} selected={sel.selected} onToggle={sel.handleToggle} />
      </div>
      <PromptActions
        actionName={sel.actionName}
        ready={ready}
        hasSelected={sel.selected.length > 0}
        onClear={sel.handleClear}
        onSubmit={handleSubmit}
      />
    </div>
  );
};
