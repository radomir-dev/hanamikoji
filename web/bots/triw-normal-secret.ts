import type { Action, ActionName } from "../engine/types.ts";
import { CARD_COUNT, GEISHA_VALUES } from "../engine/types.ts";
import { ownerOf, possessAbsolute } from "./triw-normal-eval.ts";
import type { Position } from "./triw-normal-eval.ts";

const topUnclaimedGroup = (position: Position, counts: readonly number[], excluded: ReadonlySet<number>): number[] => {
  let bestValue = 0;
  let group: number[] = [];
  for (let geisha = CARD_COUNT - 1; geisha >= 0; geisha -= 1) {
    if ((counts[geisha] ?? 0) === 0 || excluded.has(geisha)) {
      continue;
    }
    if (possessAbsolute(position, geisha) !== 0) {
      continue;
    }
    const value = GEISHA_VALUES[geisha] ?? 0;
    if (value > bestValue) {
      bestValue = value;
      group = [geisha];
    } else if (value === bestValue && group.length > 0) {
      group.push(geisha);
    }
  }
  return group;
};

const pickProjected = (position: Position, group: readonly number[], excluded: Set<number>): number | null => {
  for (const geisha of group) {
    if (possessAbsolute(position, geisha, { secret: geisha }) === 1) {
      return geisha;
    }
    excluded.add(geisha);
  }
  return null;
};

const pickFromGroup = (position: Position, group: readonly number[], excluded: Set<number>): number | null => {
  const [single] = group;
  if (group.length === 1 && single !== undefined) {
    if (ownerOf(position.view, single) !== position.opp || possessAbsolute(position, single) === 1) {
      return single;
    }
    excluded.add(single);
    return null;
  }
  for (const geisha of group) {
    if (ownerOf(position.view, geisha) === position.me) {
      return geisha;
    }
  }
  for (const geisha of group) {
    if (ownerOf(position.view, geisha) === -1) {
      return geisha;
    }
  }
  return pickProjected(position, group, excluded);
};

const strongestHeld = (counts: readonly number[]): number => {
  for (let geisha = CARD_COUNT - 1; geisha >= 0; geisha -= 1) {
    if ((counts[geisha] ?? 0) > 0) {
      return geisha;
    }
  }
  return -1;
};

export const secretChoice = (
  position: Position,
  counts: readonly number[],
  available: ReadonlySet<ActionName>
): Action | null => {
  if (!available.has("secret")) {
    return null;
  }
  const excluded = new Set<number>();
  while (excluded.size < CARD_COUNT) {
    const group = topUnclaimedGroup(position, counts, excluded);
    if (group.length === 0) {
      break;
    }
    const choice = pickFromGroup(position, group, excluded);
    if (choice !== null) {
      return { action: "secret", card: choice };
    }
  }
  const fallback = strongestHeld(counts);
  return fallback === -1 ? null : { action: "secret", card: fallback };
};
