import type { CardPiece, TilePiece } from "./play-cards-model.ts";
import type { SlotRect } from "./play-slot-context.ts";
import type { PlaySnapshot } from "./types.ts";

export interface RectContext {
  pieces: CardPiece[];
  rects: Record<string, SlotRect>;
  totals: Map<string, number>;
  snapshot: PlaySnapshot;
}

const stackTotals = (pieces: CardPiece[]): Map<string, number> => {
  const totals = new Map<string, number>();
  for (const card of pieces) {
    if (card.zone === "public-top" || card.zone === "public-bottom") {
      const key = `${card.zone}-${card.geisha}`;
      totals.set(key, (totals.get(key) ?? 0) + 1);
    }
  }
  return totals;
};

export const createRectContext = (
  pieces: CardPiece[],
  rects: Record<string, SlotRect>,
  snapshot: PlaySnapshot
): RectContext => ({ pieces, rects, totals: stackTotals(pieces), snapshot });

const handRect = (card: CardPiece, ctx: RectContext): SlotRect | null => {
  const owner = card.zone === "human-hand" ? "human" : "bot";
  const list = ctx.pieces.filter((item) => item.zone === card.zone);
  const slot = 8 - list.length + list.indexOf(card);
  return ctx.rects[`${owner}-slot-${slot}`] ?? null;
};

const playedRect = (card: CardPiece, ctx: RectContext): SlotRect | null => {
  const owner = card.zone === "human-played" ? "human" : "bot";
  const used = owner === "human" ? ctx.snapshot.used.human : ctx.snapshot.used.bot;
  let slot = used.includes("secret") ? 1 : 0;
  if (card.action === "secret") {
    slot = 0;
  }
  const rect = ctx.rects[`${owner}-slot-${slot}`];
  if (!rect) {
    return null;
  }
  const offset = Math.round(rect.w * 0.16) * (card.stackIndex ?? 0);
  return { ...rect, x: rect.x + offset, y: rect.y + offset };
};

const publicRect = (card: CardPiece, ctx: RectContext): SlotRect | null => {
  const side = card.zone === "public-top" ? "top" : "bottom";
  const rect = ctx.rects[`public-${side}-${card.geisha}`];
  if (!rect) {
    return null;
  }
  const key = `${card.zone}-${card.geisha}`;
  const total = ctx.totals.get(key) ?? 1;
  const offset = Math.max(2, Math.round(rect.w * 0.18));
  const width = rect.w + (total - 1) * offset;
  const x = rect.x + (rect.w - width) / 2 + (card.stackIndex ?? 0) * offset;
  return { x, y: rect.y, w: rect.w, h: rect.h };
};

export const cardRect = (card: CardPiece, ctx: RectContext): SlotRect | null => {
  if (card.zone === "human-hand" || card.zone === "bot-hand") {
    return handRect(card, ctx);
  }
  if (card.zone === "offer") {
    return ctx.rects[`offer-${card.slot ?? 0}`] ?? null;
  }
  if (card.zone === "human-played" || card.zone === "bot-played") {
    return playedRect(card, ctx);
  }
  return publicRect(card, ctx);
};

export const tileRect = (tile: TilePiece, rects: Record<string, SlotRect>): SlotRect | null => {
  const rect = rects[tile.target];
  if (!rect) {
    return null;
  }
  if (tile.target.includes("-slot-")) {
    const size = Math.round(rect.w * 0.58);
    return { x: rect.x + rect.w - size, y: rect.y + rect.h - size, w: size, h: size };
  }
  return rect;
};
