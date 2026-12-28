import { useId } from "react";

import { ActionArrow } from "./action-arrow.tsx";
import { ActionDigitBadge } from "./action-digit-badge.tsx";
import { ActionMark } from "./action-marks.tsx";
import { ActionTileBackground } from "./action-tile-background.tsx";
import type { ActionTileTint } from "./action-tile-background.tsx";
import { BACK_SIZE, BADGE_ORIGIN, FRONT_SIZE, LAYOUTS } from "./action-tile-layout.ts";
import type { ActionId, CardPlacement } from "./action-tile-layout.ts";
import { TileCard } from "./tile-card.tsx";

const DIGITS: Readonly<Record<ActionId, string>> = { secret: "1", elimination: "2", compromise: "3", double: "4" };

interface PlacedProps {
  card: CardPlacement;
  mono: boolean;
  shadow: string;
}

const PlacedCard = ({ card, mono, shadow }: PlacedProps) => {
  const { width, height } = card.side === "front" ? FRONT_SIZE : BACK_SIZE;
  const turn = card.turned === true ? `rotate(180 ${card.x + width / 2} ${card.y + height / 2})` : undefined;
  return (
    <>
      <g transform={turn} filter={`url(#${shadow})`}>
        <svg x={card.x} y={card.y} width={width} height={height} viewBox="0 0 140 196" overflow="visible">
          <TileCard side={card.side} mono={mono} />
          <rect x="1.5" y="1.5" width="137" height="193" rx="8" fill="none" stroke="#f4f1e6" strokeWidth="3.5" />
        </svg>
      </g>
      {card.arrow === undefined ? null : (
        <g transform={`translate(${card.x + card.arrow.x} ${card.y + card.arrow.y})`}>
          <ActionArrow mono={mono} flip={card.turned === true} glow />
        </g>
      )}
    </>
  );
};

export const ActionTile = ({ action, tint }: { action: ActionId; tint: ActionTileTint }) => {
  const shadow = `${useId().replaceAll(":", "")}-shadow`;
  const mono = tint === "grey";
  const layout = LAYOUTS[action];
  return (
    <svg viewBox="0 0 400 400" className="block w-full" role="img" aria-label="Kafelek akcji">
      <defs>
        <filter id={shadow} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="7" dy="9" stdDeviation="9" floodColor="#1a0a00" floodOpacity="1" />
        </filter>
      </defs>
      <g transform="scale(4)">
        <ActionTileBackground tint={tint} />
      </g>
      <g transform={`translate(${BADGE_ORIGIN.x} ${BADGE_ORIGIN.y})`}>
        <ActionDigitBadge digit={DIGITS[action]} />
      </g>
      {layout.cards.map((card) => (
        <PlacedCard key={`${card.x}:${card.y}`} card={card} mono={mono} shadow={shadow} />
      ))}
      {layout.marks.map(({ kind, x, y }) => (
        <g key={kind} transform={`translate(${x} ${y})`}>
          <ActionMark kind={kind} mono={mono} glow />
        </g>
      ))}
    </svg>
  );
};
