import { X } from "lucide-react";
import type { CSSProperties } from "react";

import { TILE_INDEX } from "@/components/artwork/card-art.tsx";
import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { CardFace } from "../components/cards.tsx";
import { cardRect, createRectContext, tileRect } from "./play-card-rects.ts";
import type { RectContext } from "./play-card-rects.ts";
import type { CardPiece, TilePiece } from "./play-cards-model.ts";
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

const CardView = ({ card, selected }: { card: CardPiece; selected: boolean }) => (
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

const CardLayerItem = ({ card, ctx, selected }: { card: CardPiece; ctx: RectContext; selected: boolean }) => {
  const rect = cardRect(card, ctx);
  if (!rect) {
    return null;
  }
  return (
    <div
      className="absolute transition-[transform,width,height] duration-300 ease-out motion-reduce:transition-none"
      style={positionStyle(rect, selected ? 30 : 20)}
    >
      <CardView card={card} selected={selected} />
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

const discardMarkerStyle = (rect: SlotRect): CSSProperties => {
  const size = Math.max(14, Math.round(rect.w * 0.46));
  const offsetX = Math.round(rect.w * 0.42);
  return {
    position: "absolute",
    left: 0,
    top: 0,
    width: size,
    height: size,
    zIndex: 50,
    transform: `translate(${rect.x + rect.w + offsetX - size}px, ${rect.y + 2}px)`,
  };
};

const DiscardMarker = ({
  owner,
  pieces,
  rects,
}: {
  owner: "human" | "bot";
  pieces: CardPiece[];
  rects: Record<string, SlotRect>;
}) => {
  const t = useT();
  const hasDiscards = pieces.some((card) => card.zone === `${owner}-played` && card.action === "trade_off");
  const rect = rects[`${owner}-discard`];
  if (!hasDiscards || !rect) {
    return null;
  }
  const style = discardMarkerStyle(rect);
  return (
    <div
      className="pointer-events-none absolute grid place-items-center rounded-full border border-ink-red bg-surface text-ink-red shadow-card"
      style={style}
      title={t("game.table.discards")}
      aria-label={t("game.table.discards")}
    >
      <X size={Math.round(Number(style.width) * 0.65)} strokeWidth={2.5} aria-hidden="true" />
    </div>
  );
};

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
}) => {
  const ctx: RectContext = createRectContext(pieces, rects, snapshot);
  const selected = new Set(selectedIds);
  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-visible">
      {pieces.map((card) => (
        <CardLayerItem key={card.id} card={card} ctx={ctx} selected={selected.has(card.id)} />
      ))}
      {tiles.map((tile) => (
        <TileLayerItem key={tile.id} tile={tile} rects={rects} snapshot={snapshot} selectedAction={selectedAction} />
      ))}
      <DiscardMarker owner="human" pieces={pieces} rects={rects} />
      <DiscardMarker owner="bot" pieces={pieces} rects={rects} />
    </div>
  );
};
