import { ACTION_CHECK, ACTION_CROSS } from "./action-marks-data.ts";
import { InkPath } from "./ink-path.tsx";

const MARKS = { check: ACTION_CHECK, cross: ACTION_CROSS } as const;

export type ActionMarkKind = keyof typeof MARKS;

export const ActionMark = ({
  kind,
  mono = false,
  glow = false,
}: {
  kind: ActionMarkKind;
  mono?: boolean;
  glow?: boolean;
}) => <InkPath shape={MARKS[kind]} mono={mono} glow={glow} />;
