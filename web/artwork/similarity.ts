const WHITE_FROM = 250;
const BLUR_SIGMA = 2;

const kernel = (): number[] => {
  const radius = Math.ceil(BLUR_SIGMA * 3);
  const weights = Array.from({ length: 2 * radius + 1 }, (_, index) =>
    Math.exp(-((index - radius) ** 2) / (2 * BLUR_SIGMA ** 2))
  );
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return weights.map((weight) => weight / total);
};

const blurPixel = (
  source: Float32Array,
  size: { width: number; height: number },
  at: { x: number; y: number; channel: number },
  horizontal: boolean
): number => {
  const weights = kernel();
  const radius = (weights.length - 1) / 2;
  let sum = 0;
  for (const [tap, weight] of weights.entries()) {
    const shift = tap - radius;
    const x = horizontal ? Math.min(size.width - 1, Math.max(0, at.x + shift)) : at.x;
    const y = horizontal ? at.y : Math.min(size.height - 1, Math.max(0, at.y + shift));
    sum += weight * (source[(y * size.width + x) * 4 + at.channel] ?? 0);
  }
  return sum;
};

const blurPass = (source: Float32Array, width: number, height: number, horizontal: boolean): Float32Array => {
  const target = new Float32Array(source.length);
  for (let index = 0; index < width * height * 3; index += 1) {
    const channel = index % 3;
    const pixel = Math.floor(index / 3);
    const at = { x: pixel % width, y: Math.floor(pixel / width), channel };
    target[pixel * 4 + channel] = blurPixel(source, { width, height }, at, horizontal);
  }
  return target;
};

const blurred = (image: ImageData): Uint8ClampedArray => {
  const start = Float32Array.from(image.data);
  const result = blurPass(blurPass(start, image.width, image.height, true), image.width, image.height, false);
  return Uint8ClampedArray.from(result, (value) => value);
};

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

export const similarity = (rawReference: ImageData, rawCandidate: ImageData): number => {
  const reference = { data: blurred(rawReference) };
  const candidate = { data: blurred(rawCandidate) };
  const offsets = relevantOffsets(rawReference, rawCandidate);
  if (offsets.length === 0) {
    return 100;
  }
  const baseline = squaredError(reference.data, channelMeans(reference.data, offsets), offsets);
  const error = squaredError(reference.data, candidate.data, offsets);
  return baseline === 0 ? 0 : Math.round(Math.max(0, 1 - error / baseline) * 100);
};
