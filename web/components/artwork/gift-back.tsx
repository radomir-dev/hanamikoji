import { useId } from "react";

import { GIFT_BACK } from "./gift-back-data.ts";
import { GIFT_TITLE } from "./gift-back-title.ts";

const { width, height, base, layers, details } = GIFT_BACK;

export const GIFT_BACK_ASPECT = `${width}/${height}`;

const Paths = ({ items, filter }: { items: readonly { fill: string; path: string }[]; filter: string }) => (
  <g filter={filter}>
    {items.map(({ fill, path }) => (
      <path key={fill} d={path} fill={fill} />
    ))}
  </g>
);

const CORNER_SCALE = 0.3345;
const CORNER_EDGE = 189;
const CORNER_PLACEMENTS = [
  `translate(${width} ${height})`,
  `translate(0 ${height}) rotate(90)`,
  "rotate(180)",
  `translate(${width} 0) rotate(270)`,
] as const;

const OrnamentHalf = () => (
  <>
    <path d="M-101.1 -101.1A124 124 0 0 1 5.4 -24.2" />
    <path d="M24.2 5.4A124 124 0 0 0 101.1 -101.1A124 124 0 0 0 -5.4 -24.2" />
    <path d="M24.2 -5.4A124 124 0 0 1 101.1 101.1" />
    <path d="M-19.8 -19.8L-57.3 -57.3M19.8 -19.8L57.3 -57.3M19.8 19.8L57.3 57.3" />
    <path d="M-19.1 -19.1A27 27 0 0 1 19.1 19.1" strokeWidth="19.5" />
    <path d="M28 0H189M143 0V-73H189M172 -21V-44H189M189 64.5H112V18.5H147V42.5H128" />
    <path d="M101.8 101.8A25.7 25.7 0 0 1 138.2 138.2" />
    <path d="M138.2 138.2L162 162" strokeLinecap="butt" />
  </>
);

const Corners = ({ filter }: { filter: string }) => (
  <g filter={filter} fill="none" stroke="#e8b650" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
    {CORNER_PLACEMENTS.map((placement) => (
      <g key={placement} transform={`${placement} scale(${CORNER_SCALE}) translate(${-CORNER_EDGE} ${-CORNER_EDGE})`}>
        <OrnamentHalf />
        <g transform="matrix(0 1 1 0 0 0)">
          <OrnamentHalf />
        </g>
      </g>
    ))}
  </g>
);

const Title = ({ filter }: { filter: string }) => (
  <path d={GIFT_TITLE.path} fill="#f4efe9" stroke="#f4efe9" strokeWidth="1.5" filter={filter} />
);

export const GiftBack = ({ titled = false }: { titled?: boolean }) => {
  const id = useId().replaceAll(":", "");
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="block w-full" role="img" aria-label="Rewers karty prezentu">
      <defs>
        <clipPath id={`${id}-card`}>
          <rect width={width} height={height} rx="14" />
        </clipPath>
        <filter id={`${id}-soft`} x="-5%" y="-5%" width="110%" height="110%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <filter id={`${id}-fine`}>
          <feGaussianBlur stdDeviation="1.2" />
        </filter>
      </defs>
      <g clipPath={`url(#${id}-card)`}>
        <rect width={width} height={height} fill={base} />
        <Paths items={layers} filter={`url(#${id}-soft)`} />
        <Corners filter={`url(#${id}-fine)`} />
        <Paths items={details} filter={`url(#${id}-fine)`} />
        {titled ? <Title filter={`url(#${id}-fine)`} /> : null}
      </g>
    </svg>
  );
};
