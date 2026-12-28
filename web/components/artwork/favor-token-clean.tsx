import { FAVOR_CLEAN_PATH } from "./favor-ornament-clean.ts";
import { FavorTokenFrame, SHADOW, STROKE } from "./favor-token-frame.tsx";

const PLACEMENT = "translate(49.83 49.88) rotate(44.95) scale(0.0535)";

export const FavorTokenClean = () => (
  <FavorTokenFrame>
    <path
      d={FAVOR_CLEAN_PATH}
      transform={PLACEMENT}
      fill={SHADOW}
      stroke={STROKE}
      strokeWidth="3.8"
      strokeLinejoin="round"
      fillRule="evenodd"
    />
  </FavorTokenFrame>
);
