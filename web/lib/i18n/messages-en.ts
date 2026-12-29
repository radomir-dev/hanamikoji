import { enArtwork } from "./messages-en-artwork.ts";
import { enCore } from "./messages-en-core.ts";
import { enDebugger } from "./messages-en-debugger.ts";
import { enPersonas } from "./messages-en-personas.ts";
import { enPlay } from "./messages-en-play.ts";
import { enReview } from "./messages-en-review.ts";

export const en = {
  ...enCore,
  ...enPlay,
  ...enDebugger,
  ...enReview,
  ...enPersonas,
  ...enArtwork,
} as const;

export type MessageKey = keyof typeof en;
