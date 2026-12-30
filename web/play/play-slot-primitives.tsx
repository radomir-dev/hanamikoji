import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { useSlotRef } from "./play-slot-context.ts";

export const HIDDEN_SLOT = "rounded-md border border-dashed border-line/50 bg-raised/25";
export const HAND_SLOT = "w-[clamp(34px,9.2vw,42px)] aspect-[2/3] md:w-12";
export const ACTION_SLOT = "w-[clamp(30px,8vw,38px)] aspect-[2/3] md:w-10";
export const TILE_SLOT = "w-[clamp(44px,11vw,52px)] aspect-square md:w-12";
export const OFFER_SLOT = "w-[clamp(30px,8.5vw,40px)] aspect-[2/3] md:w-10";

export const SlotBox = ({ id, className, children }: { id: string; className?: string; children?: ReactNode }) => {
  const ref = useSlotRef(id);
  return (
    <div ref={ref} className={cn(HIDDEN_SLOT, className)}>
      {children}
    </div>
  );
};

interface SlotButtonProps {
  id: string;
  className?: string;
  label: string;
  disabled?: boolean;
  pressed?: boolean;
  onClick?: () => void;
}

export const SlotButton = (props: SlotButtonProps) => {
  const { id, className, label, disabled = false, pressed, onClick } = props;
  const ref = useSlotRef(id);
  return (
    <button
      ref={ref}
      type="button"
      className={cn(
        HIDDEN_SLOT,
        className,
        "cursor-pointer disabled:cursor-default",
        pressed === true && "border-primary"
      )}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
    />
  );
};
