import { ACTION_ORDER } from "../components/cards.tsx";
import type { TilePiece } from "./play-cards-model.ts";
import type { PlaySnapshot } from "./types.ts";

export const tilesFor = (snapshot: PlaySnapshot): TilePiece[] => {
  const result: TilePiece[] = [];
  for (const owner of ["human", "bot"] as const) {
    const used = owner === "human" ? snapshot.used.human : snapshot.used.bot;
    for (const action of ACTION_ORDER) {
      const isUsed = used.includes(action);
      const moved = isUsed && (action === "secret" || action === "trade_off");
      let slot = used.includes("secret") ? 1 : 0;
      if (action === "secret") {
        slot = 0;
      }
      let target = `${owner}-tile-${action}`;
      if (moved) {
        target = `${owner}-action-${slot}`;
      }
      result.push({ id: `${owner}-tile-${action}`, kind: "tile", action, owner, faceUp: !isUsed, target });
    }
  }
  return result;
};
