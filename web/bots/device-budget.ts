const REFERENCE_OPS = 50_000_000;
const STORE_KEY = "hanamikoji.budgetScale";
const MIN_SCALE = 0.4;
const MAX_SCALE = 1.3;
const WORKLOAD = 1_000_000;

let cached: number | null = null;

const clamp = (value: number): number => Math.min(MAX_SCALE, Math.max(MIN_SCALE, value));

const runWorkload = (): number => {
  const started = performance.now();
  let value = 0;
  for (let index = 0; index < WORKLOAD; index += 1) {
    value = (value * 31 + index) % 2_147_483_647;
  }
  const elapsed = Math.max(performance.now() - started, 0.1);
  return (WORKLOAD / elapsed) * 1000;
};

export const budgetScale = (): number => {
  if (cached !== null) {
    return cached;
  }
  try {
    const stored = localStorage.getItem(STORE_KEY);
    if (stored !== null) {
      const parsed = Number(stored);
      if (Number.isFinite(parsed) && parsed >= MIN_SCALE && parsed <= MAX_SCALE) {
        cached = parsed;
        return cached;
      }
    }
  } catch {
    // storage may be unavailable in private mode
  }
  cached = clamp(runWorkload() / REFERENCE_OPS);
  try {
    localStorage.setItem(STORE_KEY, String(cached));
  } catch {
    // ignore storage failures
  }
  return cached;
};
