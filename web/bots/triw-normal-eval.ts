import { CARD_COUNTS } from "../engine/cards.ts";
import { CARD_COUNT, GEISHA_VALUES, otherSeat, seatOf } from "../engine/types.ts";
import type { PlayerView, Seat } from "../engine/types.ts";
import { cardAt, countCards, sumCounts } from "./triw-normal-counts.ts";
import type { CardCounts } from "./triw-normal-counts.ts";

const VALIDATION_CAPACITY = 8;
const ZERO_COUNTS: CardCounts = Array.from({ length: CARD_COUNT }, () => 0);
export const EMPTY_COUNTS: readonly number[] = ZERO_COUNTS;

export interface Position {
  view: PlayerView;
  me: Seat;
  opp: Seat;
  discards: CardCounts;
  secret: number | null;
  myValidated: number;
  oppValidated: number;
}

export interface Projection {
  addMine?: readonly number[];
  addOpp?: readonly number[];
  discards?: readonly number[];
  secret?: number | null;
}

export interface SimulationOptions {
  relative?: boolean;
  discards?: readonly number[];
  addMine?: readonly number[];
  addOpp?: readonly number[];
}

export const positionFromView = (view: PlayerView): Position => {
  const me = seatOf(view.player);
  const opp = otherSeat(me);
  const used = view.actions_used[me] ?? [];
  const myValidated = sumCounts(view.public[me] ?? []) + (used.includes("secret") ? 1 : 0);
  const oppValidated = sumCounts(view.public[opp] ?? []);
  return {
    view,
    me,
    opp,
    discards: countCards(view.discards),
    secret: view.secret,
    myValidated,
    oppValidated,
  };
};

export const ownerOf = (view: PlayerView, geisha: number): Seat | -1 => {
  const owner = view.geisha_owner[geisha] ?? -1;
  return owner === 0 || owner === 1 ? owner : -1;
};

const majorityNeeded = (available: number, owner: Seat | -1, me: Seat): [number, number] => {
  if (owner === -1) {
    const needed = Math.floor(available / 2) + 1;
    return [needed, needed];
  }
  const ownerNeeded = Math.ceil(available / 2);
  const challengerNeeded = Math.floor(available / 2) + 1;
  return owner === me ? [ownerNeeded, challengerNeeded] : [challengerNeeded, ownerNeeded];
};

const publicCount = (position: Position, seat: Seat, geisha: number): number =>
  cardAt(position.view.public[seat], geisha);

const projectCounts = (position: Position, geisha: number, overrides: Projection) => {
  const addMine = overrides.addMine ?? EMPTY_COUNTS;
  const addOpp = overrides.addOpp ?? EMPTY_COUNTS;
  const discards = overrides.discards ?? position.discards;
  const secret = overrides.secret === undefined ? position.secret : overrides.secret;
  const mine = publicCount(position, position.me, geisha) + cardAt(addMine, geisha) + (secret === geisha ? 1 : 0);
  const theirs = publicCount(position, position.opp, geisha) + cardAt(addOpp, geisha);
  const available = Math.max(0, (CARD_COUNTS[geisha] ?? 0) - cardAt(discards, geisha));
  const myCapacity = VALIDATION_CAPACITY - position.myValidated - sumCounts(addMine);
  const oppCapacity = VALIDATION_CAPACITY - position.oppValidated - sumCounts(addOpp);
  const diff = mine - theirs - (secret === geisha ? 1 : 0);
  return { available, mine, theirs, myCapacity, oppCapacity, diff };
};

const fallsBehind = (capacity: number, margin: number, tieLost: boolean): boolean =>
  capacity + margin < 0 || (capacity + margin === 0 && tieLost);

export const possessAbsolute = (position: Position, geisha: number, overrides: Projection = {}): number => {
  const stats = projectCounts(position, geisha, overrides);
  const owner = ownerOf(position.view, geisha);
  const [myNeeded, oppNeeded] = majorityNeeded(stats.available, owner, position.me);
  if (stats.mine >= myNeeded) {
    return 1;
  }
  if (stats.theirs >= oppNeeded) {
    return -1;
  }
  if (fallsBehind(stats.myCapacity, stats.diff, owner === position.opp)) {
    return -1;
  }
  if (fallsBehind(stats.oppCapacity, -stats.diff, owner === position.me)) {
    return 1;
  }
  return 0;
};

export const possessRelative = (position: Position, geisha: number, overrides: Projection = {}): number => {
  const absolute = possessAbsolute(position, geisha, overrides);
  if (absolute !== 0) {
    return absolute;
  }
  const stats = projectCounts(position, geisha, overrides);
  const leaning = Math.sign(stats.mine - stats.theirs);
  if (leaning !== 0) {
    return leaning;
  }
  const owner = ownerOf(position.view, geisha);
  if (owner === position.me) {
    return 1;
  }
  if (owner === position.opp) {
    return -1;
  }
  return 0;
};

const holderOf = (position: Position, geisha: number, projection: Projection, relative: boolean): number =>
  relative ? possessRelative(position, geisha, projection) : possessAbsolute(position, geisha, projection);

const scoreDifference = (mine: number, opp: number, relative: boolean): number => {
  if (!relative && mine >= 11) {
    return 10_000 - opp;
  }
  if (!relative && opp >= 11) {
    return mine - 1000;
  }
  return mine - opp;
};

export const simulationDifference = (position: Position, options: SimulationOptions = {}): number => {
  const relative = options.relative ?? false;
  const projection: Projection = {
    addMine: options.addMine,
    addOpp: options.addOpp,
    discards: options.discards,
  };
  let mine = 0;
  let opp = 0;
  for (let geisha = 0; geisha < CARD_COUNT; geisha += 1) {
    const holder = holderOf(position, geisha, projection, relative);
    if (holder === 1) {
      mine += GEISHA_VALUES[geisha] ?? 0;
    } else if (holder === -1) {
      opp += GEISHA_VALUES[geisha] ?? 0;
    }
  }
  return scoreDifference(mine, opp, relative);
};
