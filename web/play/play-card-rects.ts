import { sortHumanHand } from "./play-card-queries.ts";
import type { CardPiece, TilePiece } from "./play-cards-model.ts";
import type { SlotRect } from "./play-slot-context.ts";
import type { ActionName, PlaySnapshot } from "./types.ts";

export const groupBadgesFor = (action: ActionName | null, selectedIds: string[]): Map<string, string> => {
  const badges = new Map<string, string>();
  if (action !== "competition") {
    return badges;
  }
  for (const [index, id] of selectedIds.entries()) {
    badges.set(id, index < 2 ? "1" : "2");
  }
  return badges;
};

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

const botHandRect = (card: CardPiece, ctx: RectContext): SlotRect | null => {
  const list = ctx.pieces.filter((item) => item.zone === "bot-hand");
  const rect = ctx.rects["bot-hand-stack"];
  if (!rect) {
    return null;
  }
  const cardWidth = (rect.h * 2) / 3;
  const step = (rect.w - cardWidth) / 6;
  const stackWidth = cardWidth + Math.max(0, list.length - 1) * step;
  const startX = rect.x + (rect.w - stackWidth) / 2;
  return { x: startX + list.indexOf(card) * step, y: rect.y, w: cardWidth, h: rect.h };
};

const handRect = (card: CardPiece, ctx: RectContext): SlotRect | null => {
  if (card.zone === "bot-hand") {
    return botHandRect(card, ctx);
  }
  const list = sortHumanHand(ctx.pieces.filter((item) => item.zone === "human-hand"));
  const slot = 7 - list.length + list.indexOf(card);
  return ctx.rects[`human-hand-${slot}`] ?? null;
};

const playedRect = (card: CardPiece, ctx: RectContext): SlotRect | null => {
  const owner = card.zone === "human-played" ? "human" : "bot";
  const slot = card.action === "secret" ? "secret" : "discard";
  const rect = ctx.rects[`${owner}-${slot}`];
  if (!rect) {
    return null;
  }
  const step = card.stackIndex ?? 0;
  const offsetX = Math.round(rect.w * 0.42) * step;
  const offsetY = Math.round(rect.w * 0.06) * step;
  return { ...rect, x: rect.x + offsetX, y: rect.y + offsetY };
};

const publicLayout = (rect: SlotRect, total: number) => {
  const big = rect.h >= 40;
  let baseWidth = 16;
  if (big) {
    baseWidth = 28;
  } else if (rect.h < 22) {
    baseWidth = 12;
  }
  const gap = big ? 2 : 1;
  const sideBySide = total * baseWidth + (total - 1) * gap <= rect.w;
  const step = sideBySide || total === 1 ? baseWidth + gap : (rect.w - baseWidth) / (total - 1);
  const height = baseWidth * 1.5;
  const totalWidth = Math.min(rect.w, baseWidth + step * (total - 1));
  return {
    startX: rect.x + (rect.w - totalWidth) / 2,
    y: rect.y + (rect.h - height) / 2,
    step,
    width: baseWidth,
    height,
  };
};

const publicRect = (card: CardPiece, ctx: RectContext): SlotRect | null => {
  const side = card.zone === "public-top" ? "top" : "bottom";
  const rect = ctx.rects[`public-${side}-${card.geisha}`];
  if (!rect) {
    return null;
  }
  const key = `${card.zone}-${card.geisha}`;
  const layout = publicLayout(rect, Math.max(1, ctx.totals.get(key) ?? 1));
  return {
    x: layout.startX + (card.stackIndex ?? 0) * layout.step,
    y: layout.y,
    w: layout.width,
    h: layout.height,
  };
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
  return rect;
};
