import "./tailwind.css";
import { parseAsString, useQueryState } from "nuqs";
import { NuqsAdapter } from "nuqs/adapters/react";
import { Suspense, useState } from "react";
import { createRoot } from "react-dom/client";

import { AppNav } from "./components/app-nav.tsx";
import { ROUTES, normalizedPath, withBase } from "./components/routing.ts";
import type { RoutePath } from "./components/routing.ts";
import { usePopstate } from "./components/use-app-route.ts";
import { resolveTheme, useTheme } from "./components/use-theme.ts";
import { applyLocale, resolveLocale } from "./lib/i18n/locale.ts";
import { translate } from "./lib/i18n/use-t.ts";

const carriedQuery = (themeParam: string | null, langParam: string | null): string => {
  const search = new URLSearchParams();
  if (themeParam !== null && themeParam !== "") {
    search.set("theme", themeParam === "dark" || themeParam === "light" ? themeParam : resolveTheme(null));
  }
  if (langParam !== null && langParam !== "") {
    search.set("lang", langParam);
  }
  return search.toString();
};

const shellClass = (fullHeight: boolean): string =>
  fullHeight
    ? "flex flex-col min-h-screen max-md:h-dvh max-md:min-h-0 max-md:overflow-hidden short:h-dvh short:min-h-0 short:overflow-hidden"
    : "flex min-h-screen flex-col";

const App = () => {
  const { themeParam, toggle } = useTheme();
  const [langParam] = useQueryState("lang", parseAsString);
  const [pathname, setPathname] = useState<RoutePath>(normalizedPath);

  usePopstate(setPathname);

  const navigate = (path: RoutePath): void => {
    if (path === pathname) {
      return;
    }
    const query = carriedQuery(themeParam, langParam);
    history.pushState(null, "", `${withBase(path)}${query ? `?${query}` : ""}`);
    setPathname(path);
  };

  const Route = ROUTES[pathname].component;
  const fullHeight = pathname === "/play" || pathname === "/debugger";
  return (
    <div className={shellClass(fullHeight)}>
      <AppNav pathname={pathname} onNavigate={navigate} onToggleTheme={toggle} />
      <div id="view" className={fullHeight ? "min-h-0 flex-1 max-md:overflow-hidden short:overflow-hidden" : "flex-1"}>
        <Suspense fallback={null}>
          <Route />
        </Suspense>
      </div>
    </div>
  );
};

const root = document.querySelector("#root");
const locale = resolveLocale(new URLSearchParams(location.search).get("lang"));
if (!root) {
  throw new Error(translate(locale, "common.rootMissing"));
}
applyLocale(locale);
createRoot(root).render(
  <NuqsAdapter>
    <App />
  </NuqsAdapter>
);

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(withBase("/sw.js")).catch(() => null);
  });
}
