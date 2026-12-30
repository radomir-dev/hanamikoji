import { FavorTokenArt, GeishaArt } from "@/components/artwork/card-art.tsx";
import { cn } from "@/lib/utils";

export type Favor = "me" | "opp" | "none";

export const GeishaCard = ({
  card,
  favor,
  label,
  favorLabel,
}: {
  card: number;
  favor: Favor;
  label: string;
  favorLabel: string;
}) => (
  <div className="@container relative w-full" aria-label={label}>
    <span className="block aspect-[2/3] w-full rounded-lg shadow-card">
      <GeishaArt card={card} label={label} />
    </span>
    <span
      className={cn(
        "absolute top-1/2 left-1/2 block aspect-square w-[36%] -translate-x-1/2 -translate-y-1/2 transition-transform duration-700 ease-out select-none motion-reduce:transition-none",
        favor === "me" && "translate-y-[calc(-50%+170%)]",
        favor === "opp" && "translate-y-[calc(-50%-170%)]"
      )}
      aria-label={favorLabel}
      title={favorLabel}
    >
      <FavorTokenArt label={favorLabel} />
    </span>
  </div>
);
