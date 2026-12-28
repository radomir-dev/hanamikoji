import { useId } from "react";

import { TILE_CARD_BACK, TILE_CARD_FRONT } from "./tile-card-data.ts";

const WIDTH = 140;
const HEIGHT = 196;
const RADIUS = 9;
const MONO = "0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0 0 0 1 0";

const SIDES = { front: TILE_CARD_FRONT, back: TILE_CARD_BACK };

export type TileCardSide = keyof typeof SIDES;

const Paths = ({ items, filter }: { items: readonly { fill: string; path: string }[]; filter: string }) => (
  <g filter={filter}>
    {items.map(({ fill, path }) => (
      <path key={fill} d={path} fill={fill} />
    ))}
  </g>
);

export const TileCard = ({ side, mono = false }: { side: TileCardSide; mono?: boolean }) => {
  const id = useId().replaceAll(":", "");
  const { base, layers, details } = SIDES[side];
  return (
    <>
      <defs>
        <clipPath id={`${id}-card`}>
          <rect width={WIDTH} height={HEIGHT} rx={RADIUS} />
        </clipPath>
        <filter id={`${id}-soft`} x="-5%" y="-5%" width="110%" height="110%">
          <feGaussianBlur stdDeviation="0.8" />
        </filter>
        <filter id={`${id}-fine`} x="-5%" y="-5%" width="110%" height="110%">
          <feGaussianBlur stdDeviation="0.6" />
        </filter>
        <filter id={`${id}-mono`} colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values={MONO} />
        </filter>
      </defs>
      <g clipPath={`url(#${id}-card)`} filter={mono ? `url(#${id}-mono)` : undefined}>
        <rect width={WIDTH} height={HEIGHT} fill={base} />
        <Paths items={layers} filter={`url(#${id}-soft)`} />
        <Paths items={details} filter={`url(#${id}-fine)`} />
      </g>
    </>
  );
};
