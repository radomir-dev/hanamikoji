import type { ReactNode } from "react";

import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

const FighterBox = ({ starts, children }: { starts: boolean; children: ReactNode }) => (
  <div
    className={cn(
      "flex min-w-0 flex-col rounded-2xl border-2 bg-raised transition-[border-color,box-shadow] duration-500 ease-out max-md:flex-1 md:min-h-0 md:flex-1 md:justify-center short:min-h-0 short:flex-1 short:justify-center",
      starts
        ? "border-primary shadow-[0_0_24px_-3px_var(--color-primary)] ring-2 ring-primary/30"
        : "border-line shadow-none"
    )}
  >
    {children}
  </div>
);

const StarterOption = ({ checked, label, onSelect }: { checked: boolean; label: string; onSelect: () => void }) => (
  <button
    type="button"
    aria-pressed={checked}
    onClick={onSelect}
    className={cn(
      "relative z-10 h-7 w-[78px] cursor-pointer rounded-full px-3 text-xs font-bold transition-colors duration-300 ease-out md:h-8 md:w-[92px]",
      checked ? "text-surface" : "text-text-2 hover:text-foreground"
    )}
  >
    {label}
  </button>
);

interface StarterProps {
  topStarts: boolean;
  topLabel: string;
  bottomLabel: string;
  onTopStartsChange: (topStarts: boolean) => void;
}

const StarterTrack = ({ topStarts, topLabel, bottomLabel, onTopStartsChange }: StarterProps) => (
  <div className="relative flex rounded-full border border-line bg-surface p-0.5">
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-primary transition-transform duration-300 ease-out",
        topStarts ? "translate-x-0" : "translate-x-full"
      )}
    />
    <StarterOption
      checked={topStarts}
      label={topLabel}
      onSelect={() => {
        onTopStartsChange(true);
      }}
    />
    <StarterOption
      checked={!topStarts}
      label={bottomLabel}
      onSelect={() => {
        onTopStartsChange(false);
      }}
    />
  </div>
);

const StarterChoice = (props: StarterProps) => {
  const t = useT();
  return (
    <div className="flex shrink-0 flex-col items-center justify-center gap-1 md:justify-center short:justify-center">
      <span className="text-[10px] font-bold tracking-[0.14em] text-text-2 uppercase">
        {t("game.versus.whoStarts")}
      </span>
      <StarterTrack {...props} />
    </div>
  );
};

interface VersusProps {
  top: ReactNode;
  bottom: ReactNode;
  topLabel: string;
  bottomLabel: string;
  topStarts: boolean;
  onTopStartsChange: (topStarts: boolean) => void;
}

export const Versus = ({ top, bottom, topLabel, bottomLabel, topStarts, onTopStartsChange }: VersusProps) => (
  <div className="mb-4 flex flex-col items-stretch gap-2 max-md:mb-0 max-md:flex-1 md:mb-0 md:min-h-0 md:flex-1 md:flex-row md:gap-3 short:mb-0 short:min-h-0 short:flex-1 short:flex-row short:gap-2">
    <FighterBox starts={topStarts}>{top}</FighterBox>
    <StarterChoice
      topStarts={topStarts}
      topLabel={topLabel}
      bottomLabel={bottomLabel}
      onTopStartsChange={onTopStartsChange}
    />
    <FighterBox starts={!topStarts}>{bottom}</FighterBox>
  </div>
);
