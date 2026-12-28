import { FAVOR_INK_PATH, FAVOR_SHADE_PATH } from "./favor-ornament-path.ts";
import { FavorTokenFrame, SHADOW, STROKE } from "./favor-token-frame.tsx";

export const FavorToken = () => (
  <FavorTokenFrame>
    <g fillRule="evenodd">
      <path d={FAVOR_SHADE_PATH} fill={SHADOW} />
      <path d={FAVOR_INK_PATH} fill={STROKE} />
    </g>
  </FavorTokenFrame>
);
