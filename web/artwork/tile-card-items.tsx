import { ACTION_ARROW } from "@/components/artwork/action-arrow-data.ts";
import { ARROW_ASPECT, ActionArrow } from "@/components/artwork/action-arrow.tsx";
import { TileCard } from "@/components/artwork/tile-card.tsx";
import type { TileCardSide } from "@/components/artwork/tile-card.tsx";

import type { ArtItem } from "./catalog.tsx";

const CARDS: readonly (readonly [TileCardSide, boolean, string, string])[] = [
  ["front", false, "front-color", "Awers (kolor)"],
  ["front", true, "front-bw", "Awers (czarno-biały)"],
  ["back", false, "back-color", "Rewers (kolor)"],
  ["back", true, "back-bw", "Rewers (czarno-biały)"],
];

export const tileCardItems = (ref: (path: string) => string): ArtItem[] =>
  CARDS.map(([side, mono, file, label]) => ({
    label,
    aspect: "140/196",
    reference: ref(`derived/cards/${file}.png`),
    render: () => (
      <svg viewBox="0 0 140 196" className="block w-full" role="img" aria-label={label}>
        <TileCard side={side} mono={mono} />
      </svg>
    ),
  }));

const ARROWS = [
  ["arrow", false, "Strzałka (kolor)"],
  ["arrow-bw", true, "Strzałka (czarno-biała)"],
] as const;

export const arrowItems = (ref: (path: string) => string): ArtItem[] =>
  ARROWS.map(([file, mono, label]) => ({
    label,
    aspect: ARROW_ASPECT,
    reference: ref(`derived/cards/${file}.png`),
    render: () => (
      <svg
        viewBox={`0 0 ${ACTION_ARROW.width} ${ACTION_ARROW.height}`}
        className="block w-full"
        role="img"
        aria-label={label}
      >
        <ActionArrow mono={mono} />
      </svg>
    ),
  }));
