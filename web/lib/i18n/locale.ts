import { parseAsString, useQueryState } from "nuqs";
import { useEffect } from "react";

export const LOCALES = ["en", "pl"] as const;
export type Locale = (typeof LOCALES)[number];

const STORAGE_KEY = "hanamikoji-lang";

export const isLocale = (value: string | null): value is Locale => value === "en" || value === "pl";

const storedLocale = (): string | null => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

export const resolveLocale = (param: string | null): Locale => {
  if (isLocale(param)) {
    return param;
  }
  const stored = storedLocale();
  if (isLocale(stored)) {
    return stored;
  }
  return navigator.language.toLowerCase().startsWith("pl") ? "pl" : "en";
};

export const applyLocale = (locale: Locale): void => {
  document.documentElement.lang = locale;
};

export const useLocale = () => {
  const [param, setParam] = useQueryState("lang", parseAsString);
  const locale = resolveLocale(param);

  useEffect(() => {
    applyLocale(locale);
  }, [locale]);

  const handleSetLocale = (next: Locale): void => {
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage unavailable */
    }
    applyLocale(next);
    void setParam(next, { history: "replace" });
  };

  return { locale, setLocale: handleSetLocale };
};
