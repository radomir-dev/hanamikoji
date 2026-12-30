import { and32, normalize32, or32, shiftLeft32, shiftRight32, xor32 } from "./bitwise.ts";

const STATE_SIZE = 624;
const MIDDLE_WORD = 397;
const UPPER_MASK = 0x80_00_00_00;
const LOWER_MASK = 0x7f_ff_ff_ff;
const MATRIX_A = 0x99_08_b0_df;
const TEMPER_MASK_A = 0x9d_2c_56_80;
const TEMPER_MASK_B = 0xef_c6_00_00;
const INIT_CONST = 1_812_433_253;
const MIX_CONST_A = 1_664_525;
const MIX_CONST_B = 1_566_083_941;
const DEFAULT_SEED = 19_650_218;
const TWO_32 = 4_294_967_296n;

const seedWords = (seed: number | bigint): number[] => {
  let value = typeof seed === "bigint" ? seed : BigInt(Math.trunc(seed));
  if (value < 0n) {
    value = -value;
  }
  if (value === 0n) {
    return [0];
  }
  const words: number[] = [];
  let rest = value;
  while (rest > 0n) {
    words.push(Number(rest % TWO_32));
    rest /= TWO_32;
  }
  return words;
};

export class Random {
  private readonly mt: Uint32Array;
  private index: number;

  constructor(seed: number | bigint) {
    this.mt = new Uint32Array(STATE_SIZE);
    this.index = STATE_SIZE;
    this.initByArray(seedWords(seed));
  }

  clone(): Random {
    const copy = new Random(0);
    copy.mt.set(this.mt);
    copy.index = this.index;
    return copy;
  }

  nextUint32(): number {
    if (this.index >= STATE_SIZE) {
      this.twist();
    }
    let value = this.at(this.index);
    this.index += 1;
    value = xor32(value, shiftRight32(value, 11));
    value = xor32(value, and32(shiftLeft32(value, 7), TEMPER_MASK_A));
    value = xor32(value, and32(shiftLeft32(value, 15), TEMPER_MASK_B));
    return xor32(value, shiftRight32(value, 18));
  }

  getRandBits(bits: number): bigint {
    if (bits <= 0) {
      throw new RangeError(`bit count must be positive: ${bits}`);
    }
    const words = Math.floor((bits - 1) / 32) + 1;
    let result = 0n;
    let remaining = bits;
    for (let index = 0; index < words; index += 1) {
      let word = this.nextUint32();
      if (remaining < 32) {
        word = Math.floor(word / 2 ** (32 - remaining));
      }
      result += BigInt(word) * TWO_32 ** BigInt(index);
      remaining -= 32;
    }
    return result;
  }

  randrange(stop: number): number {
    return this.randBelow(stop);
  }

  shuffle(items: unknown[]): void {
    for (let index = items.length - 1; index > 0; index -= 1) {
      const target = this.randBelow(index + 1);
      const current = items[index];
      const other = items[target];
      if (current !== undefined && other !== undefined) {
        items[index] = other;
        items[target] = current;
      }
    }
  }

  private at(index: number): number {
    return this.mt[index] ?? 0;
  }

  private wrapIndex(index: number): number {
    if (index < STATE_SIZE) {
      return index;
    }
    this.mt[0] = this.at(STATE_SIZE - 1);
    return 1;
  }

  private randBelow(bound: number): number {
    if (bound <= 0) {
      throw new RangeError(`bound must be positive: ${bound}`);
    }
    const bits = bound.toString(2).length;
    let value = Number(this.getRandBits(bits));
    while (value >= bound) {
      value = Number(this.getRandBits(bits));
    }
    return value;
  }

  private initByArray(key: number[]): void {
    this.initGenrand(DEFAULT_SEED);
    const tailStart = this.mixKey(key);
    this.mixTail(tailStart);
    this.mt[0] = UPPER_MASK;
  }

  private initGenrand(seed: number): void {
    this.mt[0] = normalize32(seed);
    for (let index = 1; index < STATE_SIZE; index += 1) {
      const previous = this.at(index - 1);
      const mixed = xor32(previous, shiftRight32(previous, 30));
      this.mt[index] = normalize32(Math.imul(mixed, INIT_CONST) + index);
    }
  }

  private mixKey(key: number[]): number {
    let i = 1;
    let j = 0;
    let remaining = Math.max(STATE_SIZE, key.length);
    while (remaining > 0) {
      const previous = this.at(i - 1);
      const mixed = normalize32(Math.imul(xor32(previous, shiftRight32(previous, 30)), MIX_CONST_A));
      const addition = (key[j] ?? 0) + j;
      this.mt[i] = normalize32(xor32(this.at(i), mixed) + addition);
      i = this.wrapIndex(i + 1);
      j += 1;
      if (j >= key.length) {
        j = 0;
      }
      remaining -= 1;
    }
    return i;
  }

  private mixTail(start: number): void {
    let i = start;
    let remaining = STATE_SIZE - 1;
    while (remaining > 0) {
      const previous = this.at(i - 1);
      const mixed = normalize32(Math.imul(xor32(previous, shiftRight32(previous, 30)), MIX_CONST_B));
      this.mt[i] = normalize32(xor32(this.at(i), mixed) - i);
      i = this.wrapIndex(i + 1);
      remaining -= 1;
    }
  }

  private twist(): void {
    for (let index = 0; index < STATE_SIZE - MIDDLE_WORD; index += 1) {
      this.mt[index] = this.twisted(index, index + MIDDLE_WORD);
    }
    for (let index = STATE_SIZE - MIDDLE_WORD; index < STATE_SIZE - 1; index += 1) {
      this.mt[index] = this.twisted(index, index + MIDDLE_WORD - STATE_SIZE);
    }
    this.mt[STATE_SIZE - 1] = this.twisted(STATE_SIZE - 1, MIDDLE_WORD - 1);
    this.index = 0;
  }

  private twisted(index: number, other: number): number {
    const next = this.at((index + 1) % STATE_SIZE);
    const y = or32(and32(this.at(index), UPPER_MASK), and32(next, LOWER_MASK));
    const matrix = y % 2 === 1 ? MATRIX_A : 0;
    return xor32(xor32(this.at(other), shiftRight32(y, 1)), matrix);
  }
}
