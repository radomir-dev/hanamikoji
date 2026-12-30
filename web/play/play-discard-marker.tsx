import { X } from "lucide-react";

import { useT } from "@/lib/i18n/use-t.ts";

import type { CardPiece } from "./play-cards-model.ts";
import type { SlotRect } from "./play-slot-context.ts";

const discardMarkerStyle = (rect: SlotRect): { width: number; style: React.CSSProperties } => {
  const size = Math.max(14, Math.round(rect.w * 0.46));
  const offsetX = Math.round(rect.w * 0.42);
  return {
    width: size,
    style: {
      position: "absolute",
      left: 0,
      top: 0,
      width: size,
      height: size,
      zIndex: 50,
      transform: `translate(${rect.x + rect.w + offsetX - size}px, ${rect.y + 2}px)`,
    },
  };
};

export const DiscardMarker = ({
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
  const { width, style } = discardMarkerStyle(rect);
  return (
    <div
      className="pointer-events-none absolute grid place-items-center rounded-full border border-ink-red bg-surface text-ink-red shadow-card"
      style={style}
      title={t("game.table.discards")}
      aria-label={t("game.table.discards")}
    >
      <X size={Math.round(width * 0.65)} strokeWidth={2.5} aria-hidden="true" />
    </div>
  );
};
