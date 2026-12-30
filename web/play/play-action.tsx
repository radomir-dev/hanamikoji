import { useState } from "react";

import { ACTIONS, ACTION_ORDER } from "../components/cards.tsx";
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
  const handlePick = (name: ActionName) => {
    setActionName(name);
    setSelected(preselected(snapshot, name));
  };
  const handleClear = () => {
    setSelected([]);
  };
  return { actionName, selected, needs, cards, handleToggle, handlePick, handleClear };
};
