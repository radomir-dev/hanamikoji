import { CARD_COUNT, GEISHA_VALUES } from "../engine/types.ts";

export interface Position {
  mine: number[];
  theirs: number[];
  hand: number[];
  favor: number[];
}

interface Tally {
  score: number;
  locked: number;
  points: number;
}

const LOCKED_WEIGHT = 1.25;
const HAND_WEIGHT = 0.4;
const FAVOR_WEIGHT = 0.35;
const EDGE_SCALE = 0.9;
const EDGE_EPSILON = 0.01;
const WIN_BONUS = 20;
const WIN_GEISHAS = 4;
const WIN_POINTS = 11;

const tallyLock = (tally: Tally, direction: number, value: number): void => {
  tally.score += direction * value * LOCKED_WEIGHT;
  tally.locked += direction;
  tally.points += direction * value;
};

const scoreGeisha = (position: Position, index: number, tally: Tally): void => {
  const value = GEISHA_VALUES[index] ?? 0;
  const mine = position.mine[index] ?? 0;
  const theirs = position.theirs[index] ?? 0;
  if (mine * 2 > value) {
    tallyLock(tally, 1, value);
    return;
  }
  if (theirs * 2 > value) {
    tallyLock(tally, -1, value);
    return;
  }
  const edge = mine - theirs + HAND_WEIGHT * (position.hand[index] ?? 0);
  const tilt =
    Math.abs(edge) < EDGE_EPSILON ? FAVOR_WEIGHT * (position.favor[index] ?? 0) : Math.tanh(edge * EDGE_SCALE);
  tally.score += value * tilt;
};

const winBonus = (tally: Tally): number => {
  if (tally.locked >= WIN_GEISHAS || tally.points >= WIN_POINTS) {
    return WIN_BONUS;
  }
  if (tally.locked <= -WIN_GEISHAS || tally.points <= -WIN_POINTS) {
    return -WIN_BONUS;
  }
  return 0;
};

export const evaluate = (position: Position): number => {
  const tally: Tally = { score: 0, locked: 0, points: 0 };
  for (let index = 0; index < CARD_COUNT; index += 1) {
    scoreGeisha(position, index, tally);
  }
  return tally.score + winBonus(tally);
};
