import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

export const LogHeader = ({ title, open, onToggle }: { title: string; open: boolean; onToggle: () => void }) => (
  <button
    type="button"
    className="mb-1 flex w-full items-center justify-between gap-2 text-left md:pointer-events-none md:mb-3"
    aria-expanded={open}
    onClick={onToggle}
  >
    <span className="font-serif text-lg font-semibold max-md:text-base">{title}</span>
    <ChevronDown
      className={cn("size-5 shrink-0 text-text-2 transition-transform md:hidden", open && "rotate-180")}
      aria-hidden="true"
    />
  </button>
);

export const asideClass = (variant: "sidebar" | "inline", open: boolean): string => {
  if (variant === "sidebar") {
    return "max-h-[calc(100dvh-8rem)] overflow-y-auto max-md:hidden";
  }
  if (open) {
    return "flex min-h-0 flex-1 flex-col max-md:fixed max-md:inset-x-2 max-md:bottom-2 max-md:z-40 max-md:max-h-[55dvh] max-md:flex-none max-md:shadow-card";
  }
  return "flex min-h-0 flex-1 flex-col max-md:h-11 max-md:max-h-none max-md:flex-none max-md:overflow-hidden";
};
