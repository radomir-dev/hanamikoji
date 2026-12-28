import { useId } from "react";

import { ActionDigitBadge, BADGE_SIZE, DIAMOND_POINTS } from "@/components/artwork/action-digit-badge.tsx";
import { ActionTileBackground } from "@/components/artwork/action-tile-background.tsx";
import type { ActionTileTint } from "@/components/artwork/action-tile-background.tsx";

import type { ArtItem } from "./catalog.tsx";

const TINTS: readonly (readonly [ActionTileTint, string])[] = [
  ["yellow", "żółty"],
  ["purple", "fioletowy"],
  ["grey", "szary"],
];

const BADGE_UNITS = 27.5;
const ORIGIN = { x: 35, y: 4.5 };
const SCALE = BADGE_SIZE / BADGE_UNITS;

const BadgeOnTile = ({ digit, tint }: { digit: string; tint: ActionTileTint }) => {
  const id = useId().replaceAll(":", "");
  return (
    <svg
      viewBox={`${ORIGIN.x} ${ORIGIN.y} ${BADGE_UNITS} ${BADGE_UNITS}`}
      className="block w-full"
      role="img"
      aria-label={`Cyfra ${digit}`}
    >
      <g transform={`translate(${ORIGIN.x} ${ORIGIN.y}) scale(${1 / SCALE})`}>
        <clipPath id={`${id}-diamond`}>
          <polygon points={DIAMOND_POINTS} />
        </clipPath>
        <g clipPath={`url(#${id}-diamond)`}>
          <g transform={`scale(${SCALE}) translate(${-ORIGIN.x} ${-ORIGIN.y})`}>
            <ActionTileBackground tint={tint} />
          </g>
        </g>
        <ActionDigitBadge digit={digit} />
      </g>
    </svg>
  );
};

export const badgeItems = (ref: (path: string) => string): ArtItem[] =>
  TINTS.flatMap(([tint, name]) =>
    ["1", "2", "3", "4"].map((digit) => ({
      label: `Cyfra ${digit} (${name})`,
      aspect: "1",
      reference: ref(`derived/badges/badge-${tint}-${digit}.png`),
      render: () => <BadgeOnTile digit={digit} tint={tint} />,
    }))
  );
