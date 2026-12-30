import type { CSSProperties } from "react";

import { TILE_INDEX } from "@/components/artwork/card-art.tsx";
import { cn } from "@/lib/utils";

import { CardFace } from "../components/cards.tsx";
import { cardRect, createRectContext, tileRect } from "./play-card-rects.ts";
import type { RectContext } from "./play-card-rects.ts";
import type { CardPiece, TilePiece } from "./play-cards-model.ts";
import { DiscardMarker } from "./play-discard-marker.tsx";
import type { SlotRect } from "./play-slot-context.ts";
import type { ActionName, PlaySnapshot } from "./types.ts";

const BACK_URL = `${import.meta.env.BASE_URL}art/rewers.webp`;

const CardBack = () => <img src={BACK_URL} alt="" className="block size-full rounded-lg object-cover shadow-card" />;

const positionStyle = (rect: SlotRect, z: number): CSSProperties => ({
  position: "absolute",
  left: 0,
  top: 0,
  width: rect.w,
  height: rect.h,
  zIndex: z,
  transform: `translate(${rect.x}px, ${rect.y}px)`,
});

const FLIP_STYLE = { transformStyle: "preserve-3d" as const };
const FRONT_STYLE = { backfaceVisibility: "hidden" as const };
const BACK_STYLE = { backfaceVisibility: "hidden" as const, transform: "rotateY(180deg)" };
const OUTLINE = "pointer-events-none absolute -inset-0.5 rounded-lg outline-[3px] outline-primary outline-offset-1";

const CardView = ({ card, selected, badge }: { card: CardPiece; selected: boolean; badge?: string }) => (
  <div className="relative size-full" style={{ perspective: "900px" }}>
    <div
      className="relative size-full transition-transform duration-300 ease-out motion-reduce:transition-none"
      style={{ ...FLIP_STYLE, transform: `rotateY(${card.faceUp ? 0 : 180}deg)` }}
    >
      <div className="absolute inset-0" style={FRONT_STYLE}>
        {card.value === null ? <CardBack /> : <CardFace card={card.value} size="fill" />}
      </div>
      <div className="absolute inset-0" style={BACK_STYLE}>
        <CardBack />
      </div>
    </div>
    {selected ? <span className={OUTLINE} /> : null}
    {badge === undefined ? null : (
      <span className="absolute right-0.5 bottom-0.5 grid size-4 place-items-center rounded-full bg-primary text-[10px] font-bold text-surface">
        {badge}
      </span>
    )}
  </div>
);

const tileImage = (tile: TilePiece, starter: boolean): string => {
  const index = TILE_INDEX[tile.action] + (starter ? 0 : 4);
  return `${import.meta.env.BASE_URL}art/kafelki_akcji-${index}.webp`;
};

const TileView = ({ tile, starter, selected }: { tile: TilePiece; starter: boolean; selected: boolean }) => (
  <div className="relative size-full">
    <img
      src={tileImage(tile, starter)}
      alt=""
      className={cn(
        "block size-full rounded-[10%] object-cover shadow-card transition-[filter] duration-300 motion-reduce:transition-none",
        !tile.faceUp && "grayscale"
      )}
    />
    {selected ? <span className={OUTLINE} /> : null}
  </div>
);

const CardLayerItem = ({
  card,
  ctx,
  selected,
  badge,
}: {
  card: CardPiece;
  ctx: RectContext;
  selected: boolean;
  badge?: string;
}) => {
  const rect = cardRect(card, ctx);
  if (!rect) {
    return null;
  }
  return (
    <div
      className="absolute transition-[transform,width,height] duration-300 ease-out motion-reduce:transition-none"
      style={positionStyle(rect, selected ? 30 : 20)}
    >
      <CardView card={card} selected={selected} badge={badge} />
    </div>
  );
};

const TileLayerItem = ({
  tile,
  rects,
  snapshot,
  selectedAction,
}: {
  tile: TilePiece;
  rects: Record<string, SlotRect>;
  snapshot: PlaySnapshot;
  selectedAction: ActionName | null;
}) => {
  const rect = tileRect(tile, rects);
  if (!rect) {
    return null;
  }
  let starter = snapshot.match_first_player === 1;
  if (tile.owner === "human") {
    starter = snapshot.match_first_player === 0;
  }
  const selected = tile.owner === "human" && tile.faceUp && tile.action === selectedAction;
  return (
    <div
      className="absolute transition-[transform,width,height] duration-300 ease-out motion-reduce:transition-none"
      style={positionStyle(rect, 40)}
    >
      <TileView tile={tile} starter={starter} selected={selected} />
    </div>
  );
};

const groupBadgesFor = (action: ActionName | null, selectedIds: string[]): Map<string, string> => {
  const badges = new Map<string, string>();
  if (action !== "competition") {
    return badges;
  }
  for (const [index, id] of selectedIds.entries()) {
    badges.set(id, index < 2 ? "1" : "2");
  }
  return badges;
};

const CardItems = ({
  pieces,
  ctx,
  selected,
  badges,
}: {
  pieces: CardPiece[];
  ctx: RectContext;
  selected: Set<string>;
  badges: Map<string, string>;
}) => (
  <>
    {pieces.map((card) => (
      <CardLayerItem
        key={card.id}
        card={card}
        ctx={ctx}
        selected={selected.has(card.id)}
        badge={selected.has(card.id) ? badges.get(card.id) : undefined}
      />
    ))}
  </>
);

export const PlayCardLayer = ({
  pieces,
  tiles,
  rects,
  selectedIds,
  selectedAction,
  snapshot,
}: {
  pieces: CardPiece[];
  tiles: TilePiece[];
  rects: Record<string, SlotRect>;
  selectedIds: string[];
  selectedAction: ActionName | null;
  snapshot: PlaySnapshot;
}) => (
  <div className="pointer-events-none absolute inset-0 z-20 overflow-visible">
    <CardItems
      pieces={pieces}
      ctx={createRectContext(pieces, rects, snapshot)}
      selected={new Set(selectedIds)}
      badges={groupBadgesFor(selectedAction, selectedIds)}
    />
    {tiles.map((tile) => (
      <TileLayerItem key={tile.id} tile={tile} rects={rects} snapshot={snapshot} selectedAction={selectedAction} />
    ))}
    <DiscardMarker owner="human" pieces={pieces} rects={rects} />
    <DiscardMarker owner="bot" pieces={pieces} rects={rects} />
  </div>
);
