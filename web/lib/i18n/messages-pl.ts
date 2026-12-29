import type { MessageKey } from "./messages-en.ts";
import { plArtwork } from "./messages-pl-artwork.ts";
import { plCore } from "./messages-pl-core.ts";
import { plDebugger } from "./messages-pl-debugger.ts";
import { plPersonas } from "./messages-pl-personas.ts";
import { plPlay } from "./messages-pl-play.ts";
import { plReview } from "./messages-pl-review.ts";

export const pl: Record<MessageKey, string> = {
  ...plCore,
  ...plPlay,
  ...plDebugger,
  ...plReview,
  ...plPersonas,
  ...plArtwork,
};
