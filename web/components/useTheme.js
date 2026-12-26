import { parseAsString, useQueryState } from "nuqs";
import { useEffect } from "react";

function applyTheme(theme) {
  if (theme === "dark" || theme === "light") {
    document.documentElement.dataset.theme = theme;
  }
}

function storedTheme() {
  try {
    return localStorage.getItem("hanamikoji-theme");
  } catch {
    return null;
  }
}

export function resolveTheme(param) {
  if (param === "dark" || param === "light") {
    return param;
  }
  const stored = storedTheme();
  return stored === "dark" || stored === "light" ? stored : "light";
}

export function useTheme() {
  const [themeParam, setThemeParam] = useQueryState("theme", parseAsString);

  useEffect(() => {
    applyTheme(resolveTheme(themeParam));
  }, [themeParam]);

  function toggle() {
    const next = resolveTheme(themeParam) === "dark" ? "light" : "dark";
    applyTheme(next);
    try {
      localStorage.setItem("hanamikoji-theme", next);
    } catch {
      /* storage unavailable */
    }
    setThemeParam(next, { history: "replace" });
  }

  return { themeParam, toggle };
}
