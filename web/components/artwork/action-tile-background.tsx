import { useId } from "react";

const TINT_MATRIX = {
  yellow: "1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0",
  grey: "0.238 0.795 0.079 0 -0.059  0.238 0.795 0.079 0 -0.059  0.238 0.795 0.079 0 -0.059  0 0 0 1 0",
  purple: "0.522 0.758 -1.026 0 0.047  0.096 0.722 -0.258 0 0.046  1.291 -0.212 -0.061 0 -0.303  0 0 0 1 0",
} as const;

export type ActionTileTint = keyof typeof TINT_MATRIX;

const BLOBS = [
  { x: 0, y: 4, r: 38, fill: "#f2e23c", opacity: 0.95 },
  { x: 0, y: 88, r: 52, fill: "#bd5236", opacity: 0.95 },
  { x: 100, y: 100, r: 40, fill: "#d9a050", opacity: 0.7 },
  { x: 60, y: 78, r: 24, fill: "#a8652a", opacity: 0.55 },
  { x: 100, y: 5, r: 30, fill: "#d68f26", opacity: 0.6 },
] as const;

const LEAVES = [
  { x: 19, y: 11, rx: 3.4, ry: 2.2, angle: 30, opacity: 0.45 },
  { x: 28, y: 16, rx: 2, ry: 2.6, angle: -20, opacity: 0.3 },
  { x: 59, y: 30, rx: 2.6, ry: 1.7, angle: 70, opacity: 0.35 },
  { x: 84, y: 25, rx: 4, ry: 2.8, angle: -35, opacity: 0.5 },
  { x: 94, y: 16, rx: 2.2, ry: 3, angle: 10, opacity: 0.3 },
  { x: 41, y: 3, rx: 3, ry: 1.8, angle: 55, opacity: 0.25 },
] as const;

const Leaves = ({ filter }: { filter: string }) => (
  <g fill="#b5472f" filter={filter}>
    {LEAVES.map(({ x, y, rx, ry, angle, opacity }) => (
      <ellipse
        key={`${x}:${y}`}
        cx={x}
        cy={y}
        rx={rx}
        ry={ry}
        opacity={opacity}
        transform={`rotate(${angle} ${x} ${y})`}
      />
    ))}
  </g>
);

const BackgroundDefs = ({ id, tint }: { id: string; tint: ActionTileTint }) => (
  <defs>
    <filter id={`${id}-tint`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
      <feColorMatrix type="matrix" values={TINT_MATRIX[tint]} />
    </filter>
    <filter id={`${id}-wide`} x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="2" />
    </filter>
    <filter id={`${id}-soft`}>
      <feGaussianBlur stdDeviation="1.6" />
    </filter>
    {BLOBS.map(({ x, y, fill }) => (
      <radialGradient key={`${x}:${y}`} id={`${id}-b${x}-${y}`}>
        <stop offset="0" stopColor={fill} />
        <stop offset="1" stopColor={fill} stopOpacity="0" />
      </radialGradient>
    ))}
  </defs>
);

export const ActionTileBackground = ({ tint }: { tint: ActionTileTint }) => {
  const id = useId().replaceAll(":", "");
  return (
    <>
      <BackgroundDefs id={id} tint={tint} />
      <g filter={`url(#${id}-tint)`}>
        <rect width="100" height="100" fill="#d2962e" />
        {BLOBS.map(({ x, y, r, opacity }) => (
          <circle key={`${x}:${y}`} cx={x} cy={y} r={r} fill={`url(#${id}-b${x}-${y})`} opacity={opacity} />
        ))}
        <g filter={`url(#${id}-wide)`}>
          <polygon points="-5,-5 21,-5 20,20 11,30 -5,32" fill="#f0de3c" />
          <polygon points="-5,32 11,34 26,52 31,70 32,105 -5,105" fill="#d46a3e" />
          <rect x="30" y="56" width="22" height="48" fill="#e2964f" opacity="0.8" />
          <circle cx="64" cy="58" r="16" fill="#a8682a" opacity="0.8" />
          <polygon points="74,36 96,40 99,78 82,92 74,62" fill="#d0703c" />
        </g>
        <Leaves filter={`url(#${id}-soft)`} />
      </g>
    </>
  );
};
