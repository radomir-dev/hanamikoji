import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

import { EntryCards } from "./play-log-cards.tsx";
import type { PlayHistoryEntry } from "./types.ts";

interface LogPreview {
  name: string;
  label: string;
  entry: PlayHistoryEntry;
}

const PreviewLine = ({ preview }: { preview: LogPreview }) => (
  <span className="flex min-w-0 flex-1 items-center justify-end gap-1.5 overflow-hidden md:hidden short:hidden">
    <span className="min-w-0 truncate text-[11px] text-text-2">
      {preview.name} · {preview.label}
    </span>
    <EntryCards entry={preview.entry} />
  </span>
);

export const LogHeader = ({
  title,
  open,
  preview,
  onToggle,
}: {
  title: string;
  open: boolean;
  preview?: LogPreview;
  onToggle: () => void;
}) => (
  <button
    type="button"
    className="mb-1 flex w-full items-center justify-between gap-2 text-left md:pointer-events-none md:mb-3 short:mb-0"
    aria-expanded={open}
    onClick={onToggle}
  >
    <span className="shrink-0 font-serif text-lg font-semibold max-md:text-base short:text-sm">{title}</span>
    {preview !== undefined && !open ? <PreviewLine preview={preview} /> : null}
    <ChevronDown
      className={cn("size-5 shrink-0 text-text-2 transition-transform md:hidden short:size-4", open && "rotate-180")}
      aria-hidden="true"
    />
  </button>
);

export const asideClass = (variant: "sidebar" | "inline", open: boolean): string => {
  if (variant === "sidebar") {
    return "max-h-[calc(100dvh-8rem)] overflow-y-auto max-md:hidden short:hidden";
  }
  if (open) {
    return "flex min-h-0 flex-1 flex-col max-md:fixed max-md:inset-x-2 max-md:bottom-2 max-md:z-40 max-md:max-h-[55dvh] max-md:flex-none max-md:shadow-card short:fixed short:inset-x-2 short:bottom-2 short:z-40 short:max-h-[70dvh] short:flex-none short:shadow-card";
  }
  return "flex min-h-0 flex-1 flex-col max-md:h-11 max-md:max-h-none max-md:flex-none max-md:overflow-hidden short:h-9 short:max-h-none short:flex-none short:overflow-hidden";
};
