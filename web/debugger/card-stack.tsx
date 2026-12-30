import { CardFace } from "../components/cards.tsx";
import type { Card } from "./types.ts";

const STEP = 7;

export const CardStack = ({ card, total, left }: { card: Card; total: number; left: number }) => (
  <span className="grid" style={{ paddingBottom: (total - 1) * STEP }}>
    <span className="invisible col-start-1 row-start-1">
      <CardFace card={card} size="lg" className="max-md:w-9" />
    </span>
    {left === 0 ? (
      <span className="col-start-1 row-start-1 rounded-[11px] border border-dashed border-line bg-raised" />
    ) : (
      Array.from({ length: left }, (_, index) => (
        <span key={index} className="col-start-1 row-start-1" style={{ transform: `translateY(${index * STEP}px)` }}>
          <CardFace card={card} size="lg" className="max-md:w-9" />
        </span>
      ))
    )}
  </span>
);
