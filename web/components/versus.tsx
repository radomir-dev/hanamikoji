import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";
import type { ReactNode } from "react";

import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

const StarterMedallion = ({ first, onToggle }: { first: number; onToggle: () => void }) => {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={first === 0 ? t("game.versus.startsLeft") : t("game.versus.startsRight")}
      className="mx-auto flex size-20 cursor-pointer flex-col items-center justify-center rounded-full border-2 border-primary bg-surface text-primary hover:bg-raised max-md:size-11 max-md:border"
    >
      <span className="font-serif text-xl leading-none font-bold tracking-widest max-md:text-[10px] max-md:tracking-normal">
        VS
      </span>
      <span className="my-0.5 md:hidden">{first === 0 ? <ArrowUp size={16} /> : <ArrowDown size={16} />}</span>
      <span className="my-0.5 max-md:hidden">{first === 0 ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}</span>
      <span className="text-[9px] font-bold tracking-[0.1em] uppercase max-md:hidden">{t("game.versus.starts")}</span>
    </button>
  );
};

const FighterBox = ({ starts, footer, children }: { starts: boolean; footer?: ReactNode; children: ReactNode }) => (
  <div
    className={cn(
      "flex min-w-0 flex-col rounded-2xl border bg-raised",
      starts ? "border-primary ring-2 ring-primary" : "border-line"
    )}
  >
    {children}
    {footer}
  </div>
);

interface VersusProps {
  left: ReactNode;
  right: ReactNode;
  rightFooter?: ReactNode;
  first: number;
  onFirstChange: (value: number) => void;
}

export const Versus = ({ left, right, rightFooter, first, onFirstChange }: VersusProps) => (
  <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-3 max-md:gap-1">
    <FighterBox starts={first === 0}>{left}</FighterBox>
    <div className="flex items-center max-md:px-0.5">
      <StarterMedallion
        first={first}
        onToggle={() => {
          onFirstChange(first === 0 ? 1 : 0);
        }}
      />
    </div>
    <FighterBox starts={first === 1} footer={rightFooter}>
      {right}
    </FighterBox>
  </div>
);
