import { NuqsAdapter } from "nuqs/adapters/react";
import { useState } from "react";
import { createRoot } from "react-dom/client";

import { AppNav } from "./components/app-nav.jsx";
import { ROUTES, normalizedPath } from "./components/routing.js";
import { usePopstate, useRouteView } from "./components/use-app-route.js";
import { resolveTheme, useTheme } from "./components/use-theme.js";

const App = () => {
  const { themeParam, toggle } = useTheme();
  const [pathname, setPathname] = useState(normalizedPath);

  usePopstate(setPathname);
  useRouteView(pathname);

  const navigate = (path) => {
    if (path === pathname) {
      return;
    }
    const theme = themeParam === "dark" || themeParam === "light" ? themeParam : resolveTheme(null);
    const search = new URLSearchParams();
    if (themeParam) {
      search.set("theme", theme);
    }
    const query = search.toString();
    history.pushState(null, "", `${path}${query ? `?${query}` : ""}`);
    setPathname(path);
  };

  const Route = ROUTES[pathname].component;
  return (
    <>
      <AppNav onNavigate={navigate} onToggleTheme={toggle} />
      <div id="view">
        <Route />
      </div>
    </>
  );
};

createRoot(document.querySelector("#root")).render(
  <NuqsAdapter>
    <App />
  </NuqsAdapter>
);
