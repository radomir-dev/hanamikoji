import { FavorTokenArt, GeishaArt } from "@/components/artwork/card-art.tsx";
import { GEISHA_STYLES } from "@/components/artwork/geisha-palette.ts";
import { cn } from "@/lib/utils";

export type Favor = "me" | "opp" | "none";

const FavorToken = ({ favor, highlighted, favorLabel }: { favor: Favor; highlighted: boolean; favorLabel: string }) => (
  <span
    className={cn(
      "absolute top-1/2 left-1/2 block aspect-square w-[36%] -translate-x-1/2 -translate-y-1/2 transition-[translate,transform,scale,filter] duration-500 ease-out select-none motion-reduce:transition-none",
      favor === "me" && "translate-y-[calc(-50%+170%)]",
      favor === "opp" && "translate-y-[calc(-50%-170%)]",
      highlighted && "z-10 scale-[1.35] brightness-110 drop-shadow-[0_0_16px_var(--color-primary)]"
    )}
    aria-label={favorLabel}
    title={favorLabel}
  >
    <FavorTokenArt label={favorLabel} />
  </span>
);

const GeishaValue = ({ card }: { card: number }) => {
  const style = GEISHA_STYLES[card];
  if (style === undefined) {
    return null;
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute top-[15.33%] flex aspect-square w-[34%] items-center justify-center select-none",
        style.moon === "left" ? "left-[13%]" : "right-[9.5%]"
      )}
    >
      <span className="font-digit text-[18cqw] leading-none text-[#2b1b14]/80">{style.value}</span>
    </span>
  );
};

export const GeishaCard = ({
  card,
  favor,
  label,
  favorLabel,
  highlighted = false,
}: {
  card: number;
  favor: Favor;
  label: string;
  favorLabel: string;
  highlighted?: boolean;
}) => (
  <div className="@container relative w-full" aria-label={label}>
    <span className="block aspect-[2/3] w-full rounded-lg shadow-card">
      <GeishaArt card={card} label={label} />
    </span>
    <GeishaValue card={card} />
    <FavorToken favor={favor} highlighted={highlighted} favorLabel={favorLabel} />
  </div>
);
