import { xor32 } from "../engine/bitwise.ts";

const TWO_32 = 4_294_967_296n;
const TWO_64 = TWO_32 * TWO_32;
const WORD_32 = 4_294_967_296;
const GOLDEN_RATIO = 0x9e_37_79_b9_7f_4a_7cn;
const MIX_CONSTANT_A = 0xbf_58_47_6d_1c_e4_b9n;
const MIX_CONSTANT_B = 0x94_d0_49_bb_13_31_11_ebn;
const HASH_START = 0x24_3f_6a_88_85_a3_08_d3n;
const HASH_PRIME = 0x00_00_01_00_00_00_01_b3n;
const SHIFT_27 = 2n ** 27n;
const SHIFT_29 = 2n ** 29n;
const SHIFT_30 = 2n ** 30n;
const SHIFT_31 = 2n ** 31n;
const SHIFT_33 = 2n ** 33n;
const FAST_MODULUS = 2_147_483_647;
const FAST_MULTIPLIER = 48_271;

export interface FastRng {
  state: number;
}

export const createFastRng = (seed: bigint): FastRng => {
  const value = Number(seed % BigInt(FAST_MODULUS));
  return { state: value === 0 ? 1 : value };
};

export const fastIndex = (rng: FastRng, bound: number): number => {
  rng.state = (rng.state * FAST_MULTIPLIER) % FAST_MODULUS;
  return rng.state % bound;
};

const xor64 = (left: bigint, right: bigint): bigint => {
  const leftHigh = Number((left / TWO_32) % TWO_32);
  const leftLow = Number(left % TWO_32);
  const rightHigh = Number((right / TWO_32) % TWO_32);
  const rightLow = Number(right % TWO_32);
  return BigInt(xor32(leftHigh, rightHigh)) * TWO_32 + BigInt(xor32(leftLow, rightLow));
};

const mul64 = (left: bigint, right: bigint): bigint => (left * right) % TWO_64;

export class Rng {
  private state: bigint;

  constructor(seed: bigint) {
    this.state = seed % TWO_64;
  }

  next(): bigint {
    this.state = (this.state + GOLDEN_RATIO) % TWO_64;
    let value = xor64(this.state, this.state / SHIFT_30);
    value = mul64(value, MIX_CONSTANT_A);
    value = xor64(value, value / SHIFT_27);
    value = mul64(value, MIX_CONSTANT_B);
    return xor64(value, value / SHIFT_31);
  }

  nextIndex(bound: number): number {
    if (bound <= 1) {
      return 0;
    }
    return Number(this.next() % BigInt(bound));
  }

  shuffle(items: number[]): void {
    for (let index = items.length - 1; index > 0; index -= 1) {
      const target = this.nextIndex(index + 1);
      const current = items[index];
      const other = items[target];
      if (current !== undefined && other !== undefined) {
        items[index] = other;
        items[target] = current;
      }
    }
  }
}

export const mixSeed = (seed: bigint, salt: bigint): bigint => {
  let value = xor64(seed % TWO_64, salt);
  value = mul64(xor64(value, value / SHIFT_33), MIX_CONSTANT_A);
  value = mul64(xor64(value, value / SHIFT_29), MIX_CONSTANT_B);
  return xor64(value, value / SHIFT_30);
};

export const hashFields = (fields: readonly number[]): bigint => {
  let hash = HASH_START;
  for (const field of fields) {
    const normalized = BigInt(((field % WORD_32) + WORD_32) % WORD_32);
    hash = mul64(xor64(hash, normalized), HASH_PRIME);
    hash = xor64(hash, hash / SHIFT_29);
  }
  return hash;
};
