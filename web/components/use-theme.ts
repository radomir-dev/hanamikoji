import { parseAsString, useQueryState } from "nuqs";
import { useEffect } from "react";

export type Theme = "dark" | "light";

const isTheme = (value: string | null): value is Theme => value === "dark" || value === "light";

const applyTheme = (theme: string | null): void => {
  if (isTheme(theme)) {
    document.documentElement.dataset.theme = theme;
  }
};

const storedTheme = (): string | null => {
  try {
    return localStorage.getItem("hanamikoji-theme");
  } catch {
    return null;
  }
};

const systemTheme = (): Theme =>
  typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";

export const resolveTheme = (param: string | null): Theme => {
  if (isTheme(param)) {
    return param;
  }
  const stored = storedTheme();
  return isTheme(stored) ? stored : systemTheme();
};

export const useTheme = () => {
  const [themeParam, setThemeParam] = useQueryState("theme", parseAsString);

  useEffect(() => {
    applyTheme(resolveTheme(themeParam));
    const explicit = isTheme(themeParam) || isTheme(storedTheme());
    const query =
      !explicit && typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    const handleChange = (event: MediaQueryListEvent) => {
      applyTheme(event.matches ? "dark" : "light");
    };
    query?.addEventListener("change", handleChange);
    return () => {
      query?.removeEventListener("change", handleChange);
    };
  }, [themeParam]);

  const handleToggle = (): void => {
    const next: Theme = resolveTheme(themeParam) === "dark" ? "light" : "dark";
    applyTheme(next);
    try {
      localStorage.setItem("hanamikoji-theme", next);
    } catch {
      /* storage unavailable */
    }
    void setThemeParam(next, { history: "replace" });
  };

  return { themeParam, toggle: handleToggle };
};
