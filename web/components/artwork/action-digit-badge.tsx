import { useId } from "react";

import { TRACED } from "./digit-fonts/traced.ts";
import { DigitInk } from "./digit-glyph.tsx";

export const BADGE_SIZE = 110;
const HALF = BADGE_SIZE / 2;
const DIAMOND_RADIUS = 50.5;

interface Placement {
  cx: number;
  cy: number;
  height: number;
}

const DEFAULT_PLACEMENT: Placement = { cx: 51, cy: 54, height: 59.4 };
const PLACEMENT: Readonly<Record<string, Placement>> = {
  "3": { cx: HALF, cy: 56, height: 54 },
};

export const DIAMOND_POINTS = [
  [HALF, HALF - DIAMOND_RADIUS],
  [HALF + DIAMOND_RADIUS, HALF],
  [HALF, HALF + DIAMOND_RADIUS],
  [HALF - DIAMOND_RADIUS, HALF],
]
  .map((point) => point.join(","))
  .join(" ");

export const ActionDigitBadge = ({ digit }: { digit: string }) => {
  const id = useId().replaceAll(":", "");
  const glyph = TRACED[digit];
  return (
    <>
      <defs>
        <mask id={`${id}-cut`} maskUnits="userSpaceOnUse" x="0" y="0" width={BADGE_SIZE} height={BADGE_SIZE}>
          <rect width={BADGE_SIZE} height={BADGE_SIZE} fill="#fff" />
          {glyph === undefined ? null : (
            <DigitInk glyph={glyph} fill="#000" {...(PLACEMENT[digit] ?? DEFAULT_PLACEMENT)} />
          )}
        </mask>
      </defs>
      <polygon points={DIAMOND_POINTS} fill="#000" mask={`url(#${id}-cut)`} />
    </>
  );
};
