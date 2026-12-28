const WHITE_FROM = 250;

const isWhite = (data: Uint8ClampedArray, offset: number): boolean =>
  (data[offset] ?? 0) >= WHITE_FROM && (data[offset + 1] ?? 0) >= WHITE_FROM && (data[offset + 2] ?? 0) >= WHITE_FROM;

const relevantOffsets = (reference: ImageData, candidate: ImageData): number[] => {
  const offsets: number[] = [];
  for (let offset = 0; offset < reference.data.length; offset += 4) {
    if (!(isWhite(reference.data, offset) && isWhite(candidate.data, offset))) {
      offsets.push(offset);
    }
  }
  return offsets;
};

const channelMeans = (data: Uint8ClampedArray, offsets: number[]): number[] =>
  [0, 1, 2].map((channel) => offsets.reduce((sum, offset) => sum + (data[offset + channel] ?? 0), 0) / offsets.length);

const squaredError = (a: Uint8ClampedArray, b: Uint8ClampedArray | number[], offsets: number[]): number => {
  let sum = 0;
  for (const offset of offsets) {
    for (const channel of [0, 1, 2]) {
      const other = b instanceof Uint8ClampedArray ? (b[offset + channel] ?? 0) : (b[channel] ?? 0);
      sum += ((a[offset + channel] ?? 0) - other) ** 2;
    }
  }
  return sum;
};

export const similarity = (reference: ImageData, candidate: ImageData): number => {
  const offsets = relevantOffsets(reference, candidate);
  if (offsets.length === 0) {
    return 100;
  }
  const baseline = squaredError(reference.data, channelMeans(reference.data, offsets), offsets);
  const error = squaredError(reference.data, candidate.data, offsets);
  return baseline === 0 ? 0 : Math.round(Math.max(0, 1 - error / baseline) * 100);
};
