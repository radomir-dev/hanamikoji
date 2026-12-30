const WORD_MOD = 4_294_967_296;
const BYTE_MOD = 256;
const HALF_MOD = 65_536;

const buildXorBytes = (): number[] => {
  const table = Array.from({ length: HALF_MOD }, () => 0);
  for (let left = 0; left < BYTE_MOD; left += 1) {
    for (let right = 0; right < BYTE_MOD; right += 1) {
      const lowBits = ((left % 2) + (right % 2)) % 2;
      const rest = table[Math.floor(left / 2) * BYTE_MOD + Math.floor(right / 2)] ?? 0;
      table[left * BYTE_MOD + right] = lowBits + 2 * rest;
    }
  }
  return table;
};

const XOR_BYTES = buildXorBytes();

const xor16 = (left: number, right: number): number => {
  const low = XOR_BYTES[(left % BYTE_MOD) * BYTE_MOD + (right % BYTE_MOD)] ?? 0;
  const leftHigh = Math.floor(left / BYTE_MOD);
  const rightHigh = Math.floor(right / BYTE_MOD);
  const high = XOR_BYTES[leftHigh * BYTE_MOD + rightHigh] ?? 0;
  return low + high * BYTE_MOD;
};

export const normalize32 = (value: number): number => {
  const result = value % WORD_MOD;
  return result < 0 ? result + WORD_MOD : result;
};

export const xor32 = (left: number, right: number): number =>
  xor16(left % HALF_MOD, right % HALF_MOD) +
  HALF_MOD * xor16(Math.floor(left / HALF_MOD), Math.floor(right / HALF_MOD));

export const and32 = (left: number, right: number): number => (left + right - xor32(left, right)) / 2;

export const or32 = (left: number, right: number): number => (left + right + xor32(left, right)) / 2;

export const shiftRight32 = (value: number, amount: number): number => Math.floor(value / 2 ** amount);

export const shiftLeft32 = (value: number, amount: number): number => (value * 2 ** amount) % WORD_MOD;
