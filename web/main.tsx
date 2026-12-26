import "./tailwind.css";
import "./tiles.css";
import { NuqsAdapter } from "nuqs/adapters/react";
import { useState } from "react";
import { createRoot } from "react-dom/client";

import { AppNav } from "./components/app-nav.tsx";
import { ROUTES, normalizedPath } from "./components/routing.ts";
import type { RoutePath } from "./components/routing.ts";
import { usePopstate } from "./components/use-app-route.ts";
import { resolveTheme, useTheme } from "./components/use-theme.ts";

const App = () => {
  const { themeParam, toggle } = useTheme();
  const [pathname, setPathname] = useState<RoutePath>(normalizedPath);

  usePopstate(setPathname);

  const navigate = (path: RoutePath): void => {
    if (path === pathname) {
      return;
    }
    const theme = themeParam === "dark" || themeParam === "light" ? themeParam : resolveTheme(null);
    const search = new URLSearchParams();
    if (themeParam !== null && themeParam !== "") {
      search.set("theme", theme);
    }
    const query = search.toString();
    history.pushState(null, "", `${path}${query ? `?${query}` : ""}`);
    setPathname(path);
  };

  const Route = ROUTES[pathname].component;
  return (
    <div className="flex min-h-screen flex-col">
      <AppNav pathname={pathname} onNavigate={navigate} onToggleTheme={toggle} />
      <div id="view" className="flex-1">
        <Route />
      </div>
    </div>
  );
};

const root = document.querySelector("#root");
if (!root) {
  throw new Error("Brak elementu #root.");
}
createRoot(root).render(
  <NuqsAdapter>
    <App />
  </NuqsAdapter>
);
