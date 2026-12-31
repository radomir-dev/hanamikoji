import { cn } from "@/lib/utils";

const ART = ["hibiki", "akane", "fumi", "kanade", "mio", "midori", "momo"] as const;

const artUrl = (name: string): string => `${import.meta.env.BASE_URL}art/${name}.webp`;

const Art = ({ name, label, className }: { name: string; label: string; className?: string }) => (
  <img
    src={artUrl(name)}
    alt={label}
    loading="lazy"
    decoding="async"
    draggable={false}
    className={cn("block size-full", className)}
  />
);

export const GiftArt = ({ card, label, square = false }: { card: number; label: string; square?: boolean }) => (
  <Art
    name={`podarunek_${ART[card] ?? ART[0]}`}
    label={label}
    className={cn("aspect-[2/3]", !square && "rounded-[6%/4%]")}
  />
);

export const GeishaArt = ({ card, label }: { card: number; label: string }) => (
  <Art name={ART[card] ?? ART[0]} label={label} className="aspect-[2/3] rounded-[6%/4%]" />
);

export const FavorTokenArt = ({ label }: { label: string }) => (
  <Art name="zeton_przychylnosci" label={label} className="aspect-square" />
);

export const TILE_INDEX = { secret: 0, trade_off: 1, gift: 2, competition: 3 } as const;

interface ActionTileArtProps {
  action: keyof typeof TILE_INDEX;
  starter: boolean;
  used: boolean;
  label: string;
}

export const ActionTileArt = ({ action, starter, used, label }: ActionTileArtProps) => (
  <span className="art-tile block w-[var(--tile-w,96px)] max-w-full transition-transform">
    <Art
      name={`kafelki_akcji-${TILE_INDEX[action] + (starter ? 0 : 4)}`}
      label={label}
      className={cn("aspect-square rounded-[7%]", used && "brightness-[.88] contrast-[1.08] grayscale")}
    />
  </span>
);
