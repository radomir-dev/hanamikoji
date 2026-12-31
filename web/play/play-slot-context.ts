import { createContext, useCallback, useContext } from "react";

export interface SlotRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

type RegisterSlot = (id: string, el: HTMLElement | null) => void;
export const SlotContext = createContext<RegisterSlot | null>(null);

export const useSlotRef = (id: string) => {
  const register = useContext(SlotContext);
  return useCallback(
    (el: HTMLElement | null) => {
      if (register) {
        register(id, el);
      }
    },
    [id, register]
  );
};
