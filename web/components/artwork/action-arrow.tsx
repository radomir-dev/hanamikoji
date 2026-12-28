import { ACTION_ARROW } from "./action-arrow-data.ts";
import { InkPath } from "./ink-path.tsx";

export const ARROW_ASPECT = `${ACTION_ARROW.width}/${ACTION_ARROW.height}`;

interface ActionArrowProps {
  mono?: boolean;
  flip?: boolean;
  glow?: boolean;
}

export const ActionArrow = ({ mono = false, flip = false, glow = false }: ActionArrowProps) => (
  <InkPath
    shape={ACTION_ARROW}
    mono={mono}
    glow={glow}
    transform={flip ? `rotate(180 ${ACTION_ARROW.width / 2} ${ACTION_ARROW.height / 2})` : undefined}
  />
);
