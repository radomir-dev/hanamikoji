import type { Locale } from "./locale.ts";

export type PluralForm = "one" | "few" | "many";

export const pluralForm = (locale: Locale, count: number): PluralForm => {
  if (locale === "en") {
    return count === 1 ? "one" : "many";
  }
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (count === 1) {
    return "one";
  }
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return "few";
  }
  return "many";
};
