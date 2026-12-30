export const envInt = (name: string, fallback: number): number => {
  const raw = typeof process === "undefined" ? undefined : process.env[name];
  if (raw === undefined) {
    return fallback;
  }
  const value = Math.trunc(Number(raw));
  return Number.isNaN(value) ? fallback : value;
};

export const envNumber = (name: string, fallback: number): number => {
  const raw = typeof process === "undefined" ? undefined : process.env[name];
  if (raw === undefined) {
    return fallback;
  }
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
};
