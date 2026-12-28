export type ActionId = "secret" | "elimination" | "compromise" | "double";

export interface CardPlacement {
  side: "front" | "back";
  x: number;
  y: number;
  turned?: boolean;
  arrow?: { x: number; y: number };
}

export interface MarkPlacement {
  kind: "check" | "cross";
  x: number;
  y: number;
}

export interface ActionLayout {
  cards: readonly CardPlacement[];
  marks: readonly MarkPlacement[];
}

export const BACK_SIZE = { width: 137, height: 191 } as const;
export const FRONT_SIZE = { width: 123, height: 169 } as const;
export const BADGE_ORIGIN = { x: 140, y: 18 } as const;

export const LAYOUTS: Readonly<Record<ActionId, ActionLayout>> = {
  secret: {
    cards: [{ side: "back", x: 128, y: 136 }],
    marks: [{ kind: "check", x: 102, y: 209 }],
  },
  elimination: {
    cards: [
      { side: "back", x: 111, y: 136 },
      { side: "back", x: 182, y: 180 },
    ],
    marks: [{ kind: "cross", x: 118, y: 173 }],
  },
  compromise: {
    cards: [
      { side: "front", x: 28, y: 188, turned: true, arrow: { x: 30, y: 57 } },
      { side: "front", x: 235, y: 193, turned: true, arrow: { x: 39, y: 59 } },
      { side: "front", x: 133, y: 129, arrow: { x: 30, y: 47 } },
    ],
    marks: [],
  },
  double: {
    cards: [
      { side: "front", x: 57, y: 160 },
      { side: "front", x: 16, y: 128, arrow: { x: 31, y: 53 } },
      { side: "front", x: 210, y: 165, turned: true },
      { side: "front", x: 251, y: 196, turned: true, arrow: { x: 30, y: 34 } },
    ],
    marks: [],
  },
};
