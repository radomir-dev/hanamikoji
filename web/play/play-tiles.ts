import { ACTION_ORDER } from "../components/cards.tsx";
import type { TilePiece } from "./play-cards-model.ts";
import type { PlaySnapshot } from "./types.ts";

export const tilesFor = (snapshot: PlaySnapshot): TilePiece[] => {
  const result: TilePiece[] = [];
  for (const owner of ["human", "bot"] as const) {
    const used = owner === "human" ? snapshot.used.human : snapshot.used.bot;
    for (const action of ACTION_ORDER) {
      const isUsed = used.includes(action);
      result.push({
        id: `${owner}-tile-${action}`,
        kind: "tile",
        action,
        owner,
        faceUp: !isUsed,
        target: `${owner}-tile-${action}`,
      });
    }
  }
  return result;
};
