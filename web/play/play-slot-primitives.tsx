import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { useSlotRef } from "./play-slot-context.ts";

export const HIDDEN_SLOT = "rounded-md";
export const HAND_SLOT =
  "h-[clamp(63px,18vw,81px)] w-[clamp(42px,12vw,54px)] md:h-[84px] md:w-14 short:h-[50px] short:w-9";
export const RESERVED_SLOT =
  "h-[clamp(57px,15.75vw,69px)] w-[clamp(38px,10.5vw,46px)] md:h-[72px] md:w-12 short:h-9 short:w-7";
export const ACTION_SLOT = "w-[clamp(30px,8vw,38px)] aspect-[2/3] md:w-10";
export const TILE_SLOT = "w-[clamp(52px,14.2vw,60px)] aspect-square md:w-[60px] short:w-9";
export const OFFER_SLOT = "w-[clamp(38px,10.5vw,48px)] shrink-0 aspect-[2/3] md:w-12 short:w-[26px]";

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
