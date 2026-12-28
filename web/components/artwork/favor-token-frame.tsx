import { useId } from "react";
import type { ReactNode } from "react";

import { FAVOR_PALETTE } from "./favor-token-palette.ts";

const GRID = 12;
const CELL = 100 / GRID;
const PAD = 1;
export const STROKE = "#472c53";
export const SHADOW = "#8876cc";

const clamp = (value: number): number => Math.min(GRID - 1, Math.max(0, value));

const cells = Array.from({ length: (GRID + 2 * PAD) ** 2 }, (_, index) => {
  const row = Math.floor(index / (GRID + 2 * PAD)) - PAD;
  const column = (index % (GRID + 2 * PAD)) - PAD;
  return { row, column, fill: FAVOR_PALETTE[clamp(row) * GRID + clamp(column)] ?? "#fff" };
});

const Watercolor = ({ blurId }: { blurId: string }) => (
  <g filter={`url(#${blurId})`}>
    {cells.map(({ row, column, fill }) => (
      <rect
        key={`${row}:${column}`}
        x={column * CELL}
        y={row * CELL}
        width={CELL + 0.2}
        height={CELL + 0.2}
        fill={fill}
      />
    ))}
  </g>
);

export const FavorTokenFrame = ({ children }: { children: ReactNode }) => {
  const id = useId().replaceAll(":", "");
  return (
    <svg viewBox="0 0 100 100" className="block w-full" role="img" aria-label="Żeton przychylności">
      <defs>
        <clipPath id={`${id}-clip`}>
          <circle cx="50" cy="50" r="50" />
        </clipPath>
        <filter id={`${id}-blur`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.6" />
        </filter>
      </defs>
      <g clipPath={`url(#${id}-clip)`}>
        <Watercolor blurId={`${id}-blur`} />
        {children}
      </g>
    </svg>
  );
};
