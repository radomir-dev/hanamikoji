import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { NuqsAdapter } from "nuqs/adapters/react";
import { parseAsString, useQueryState } from "nuqs";
import { DebuggerApp } from "./debugger/DebuggerApp.jsx";
import { ReviewerApp } from "./review/ReviewerApp.jsx";

const ROUTES = {
  "/debugger": { view: "debugger", component: DebuggerApp },
  "/reviewer": { view: "review", component: ReviewerApp },
  "/review": { view: "review", component: ReviewerApp },
};

function normalizedPath() {
  const raw = window.location.pathname.replace(/\/+$/, "") || "/";
  return ROUTES[raw] ? raw : "/debugger";
}

function setViewCss(view) {
  document.querySelectorAll("link[data-view-css]").forEach((link) => {
    link.media = link.dataset.viewCss === view ? "all" : "not all";
  });
}

function applyTheme(theme) {
  if (theme === "dark" || theme === "light") document.documentElement.dataset.theme = theme;
}

function resolveTheme(param) {
  if (param === "dark" || param === "light") return param;
  try {
    const stored = localStorage.getItem("hanamikoji-theme");
    if (stored === "dark" || stored === "light") return stored;
  } catch {
    /* storage unavailable */
  }
  return "light";
}

function App() {
  const [themeParam, setThemeParam] = useQueryState("theme", parseAsString);
  const [pathname, setPathname] = useState(normalizedPath);

  useEffect(() => {
    const raw = window.location.pathname.replace(/\/+$/, "") || "/";
    if (!ROUTES[raw]) history.replaceState(null, "", "/debugger" + window.location.search);
    const onPop = () => setPathname(normalizedPath());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    applyTheme(resolveTheme(themeParam));
  }, [themeParam]);

  useEffect(() => {
    const route = ROUTES[pathname];
    setViewCss(route.view);
    document.querySelectorAll(".app-tabs a[data-route]").forEach((link) => {
      const active = link.dataset.route === route.view;
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }, [pathname]);

  function navigate(path) {
    if (path === pathname) return;
    const theme = themeParam === "dark" || themeParam === "light" ? themeParam : resolveTheme(null);
    const search = new URLSearchParams();
    if (themeParam) search.set("theme", theme);
    const query = search.toString();
    const url = `${path}${query ? `?${query}` : ""}`;
    history.pushState(null, "", url);
    setPathname(path);
  }

  function onLinkClick(event, path) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    navigate(path);
  }

  function toggleTheme() {
    const next = resolveTheme(themeParam) === "dark" ? "light" : "dark";
    applyTheme(next);
    try {
      localStorage.setItem("hanamikoji-theme", next);
    } catch {
      /* storage unavailable */
    }
    setThemeParam(next, { history: "replace" });
  }

  const Route = ROUTES[pathname].component;
  return (
    <>
      <header className="app-nav">
        <a
          className="app-brand"
          href="/debugger"
          data-route="debugger"
          onClick={(event) => onLinkClick(event, "/debugger")}
        >
          <span className="brand-mark">花</span>
          <span>
            <strong>Hanamikoji</strong>
            <span className="sub">debugger i reviewer</span>
          </span>
        </a>
        <nav className="app-tabs" aria-label="Narzędzia">
          <a href="/debugger" data-route="debugger" onClick={(event) => onLinkClick(event, "/debugger")}>
            Debugger
          </a>
          <a href="/reviewer" data-route="review" onClick={(event) => onLinkClick(event, "/reviewer")}>
            Reviewer
          </a>
        </nav>
        <button
          type="button"
          className="ghost theme-toggle"
          title="Przełącz motyw"
          aria-label="Przełącz motyw"
          onClick={toggleTheme}
        >
          <span className="to-dark">Ciemny</span>
          <span className="to-light">Jasny</span>
        </button>
      </header>
      <div id="view">
        <Route />
      </div>
    </>
  );
}

createRoot(document.getElementById("root")).render(
  <NuqsAdapter>
    <App />
  </NuqsAdapter>,
);
