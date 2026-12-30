import { GEISHA_VALUES, otherSeat } from "../engine/types.ts";
import type { Seat } from "../engine/types.ts";
import type { World } from "./buaa-montecarlo-types.ts";

interface Tally {
  myScore: number;
  oppScore: number;
  myCount: number;
  oppCount: number;
}

const resolvedOwners = (world: World, me: Seat): number[] => {
  const opp = otherSeat(me);
  return world.marks.map((mark, geisha) => {
    const mine = world.regions[me][geisha] ?? 0;
    const theirs = world.regions[opp][geisha] ?? 0;
    if (mine > theirs) {
      return 1;
    }
    if (mine < theirs) {
      return -1;
    }
    return mark;
  });
};

const tally = (owners: readonly number[]): Tally => {
  const total: Tally = { myScore: 0, oppScore: 0, myCount: 0, oppCount: 0 };
  for (const [geisha, owner] of owners.entries()) {
    const value = GEISHA_VALUES[geisha] ?? 0;
    if (owner > 0) {
      total.myScore += value;
      total.myCount += 1;
    } else if (owner < 0) {
      total.oppScore += value;
      total.oppCount += 1;
    }
  }
  return total;
};

const tierBias = (owners: readonly number[]): number => {
  const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0] = owners;
  return 32 * g + 16 * f + 8 * (d + e) + 4 * (a + b + c);
};

export const scoreWorld = (world: World, me: Seat): number => {
  const owners = resolvedOwners(world, me);
  const total = tally(owners);
  const base = 5000 * (total.myScore - total.oppScore) + 200 * (total.myCount - total.oppCount) + tierBias(owners);
  if (total.myScore >= 11 || (total.myCount >= 4 && total.oppScore < 11)) {
    return 1_000_000 + base;
  }
  if (total.oppScore >= 11 || (total.oppCount >= 4 && total.myScore < 11)) {
    return -1_000_000 + base;
  }
  return base;
};
