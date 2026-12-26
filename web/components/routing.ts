import { DebuggerApp } from "../debugger/debugger-app.tsx";
import { ReviewerApp } from "../review/reviewer-app.tsx";

export const ROUTES = {
  "/debugger": { view: "debugger", component: DebuggerApp },
  "/reviewer": { view: "review", component: ReviewerApp },
  "/review": { view: "review", component: ReviewerApp },
};

export const rawPath = () => window.location.pathname.replace(/\/+$/u, "") || "/";

export const normalizedPath = () => {
  const raw = rawPath();
  return ROUTES[raw] ? raw : "/debugger";
};

export const setViewCss = (view) => {
  for (const link of document.querySelectorAll("link[data-view-css]")) {
    link.media = link.dataset.viewCss === view ? "all" : "not all";
  }
};

export const syncTabs = (view) => {
  for (const link of document.querySelectorAll(".app-tabs a[data-route]")) {
    const active = link.dataset.route === view;
    link.classList.toggle("active", active);
    if (active) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }
};
