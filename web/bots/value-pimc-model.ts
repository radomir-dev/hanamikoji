import { readFileSync } from "node:fs";
import path from "node:path";

import { FEATURE_DIM } from "./value-pimc-features.ts";

const HIDDEN = 128;
const OUTPUT = 1;

export interface Network {
  w0: Float64Array;
  b0: Float64Array;
  w1: Float64Array;
  b1: Float64Array;
  w2: Float64Array;
  b2: Float64Array;
}

const WEIGHT_FILE = path.join(import.meta.dirname, "value-pimc-weights.json");

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const numberList = (value: unknown, name: string, length: number): number[] => {
  if (!Array.isArray(value) || value.length !== length) {
    throw new Error(`invalid weights field ${name}`);
  }
  const result: number[] = [];
  for (const item of value) {
    if (typeof item !== "number" || !Number.isFinite(item)) {
      throw new TypeError(`invalid weights value in ${name}`);
    }
    result.push(item);
  }
  return result;
};

const field = (record: Record<string, unknown>, name: string, length: number): Float64Array => {
  const values = numberList(record[name], name, length);
  return Float64Array.from(values);
};

const parseNetwork = (raw: unknown): Network => {
  if (!isRecord(raw)) {
    throw new Error("invalid value model weights");
  }
  return {
    w0: field(raw, "W0", FEATURE_DIM * HIDDEN),
    b0: field(raw, "b0", HIDDEN),
    w1: field(raw, "W1", HIDDEN * HIDDEN),
    b1: field(raw, "b1", HIDDEN),
    w2: field(raw, "W2", HIDDEN * OUTPUT),
    b2: field(raw, "b2", OUTPUT),
  };
};

let cachedNetwork: Network | null = null;

export const defaultNetwork = (): Network => {
  if (cachedNetwork === null) {
    const raw: unknown = JSON.parse(readFileSync(WEIGHT_FILE, "utf-8"));
    cachedNetwork = parseNetwork(raw);
  }
  return cachedNetwork;
};

const affine = (input: Float64Array, weights: Float64Array, bias: Float64Array, columns: number): Float64Array => {
  const output = new Float64Array(columns);
  for (let row = 0; row < input.length; row += 1) {
    const value = input[row] ?? 0;
    if (value === 0) {
      continue;
    }
    const base = row * columns;
    for (let column = 0; column < columns; column += 1) {
      output[column] = (output[column] ?? 0) + value * (weights[base + column] ?? 0);
    }
  }
  for (let column = 0; column < columns; column += 1) {
    output[column] = (output[column] ?? 0) + (bias[column] ?? 0);
  }
  return output;
};

const relu = (values: Float64Array): Float64Array => {
  const result = new Float64Array(values.length);
  for (let index = 0; index < values.length; index += 1) {
    result[index] = Math.max(values[index] ?? 0, 0);
  }
  return result;
};

const sigmoid = (value: number): number => 1 / (1 + Math.exp(-value));

export const predict = (features: readonly number[], network: Network = defaultNetwork()): number => {
  if (features.length !== FEATURE_DIM) {
    throw new Error(`feature length ${features.length} != ${FEATURE_DIM}`);
  }
  const input = Float64Array.from(features);
  const hidden0 = relu(affine(input, network.w0, network.b0, HIDDEN));
  const hidden1 = relu(affine(hidden0, network.w1, network.b1, HIDDEN));
  const output = affine(hidden1, network.w2, network.b2, OUTPUT);
  return sigmoid(output[0] ?? 0);
};
