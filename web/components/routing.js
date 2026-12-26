import { DebuggerApp } from "../debugger/DebuggerApp.jsx";
import { ReviewerApp } from "../review/ReviewerApp.jsx";

export const ROUTES = {
  "/debugger": { view: "debugger", component: DebuggerApp },
  "/reviewer": { view: "review", component: ReviewerApp },
  "/review": { view: "review", component: ReviewerApp },
};

export function rawPath() {
  return window.location.pathname.replace(/\/+$/, "") || "/";
}

export function normalizedPath() {
  const raw = rawPath();
  return ROUTES[raw] ? raw : "/debugger";
}

export function setViewCss(view) {
  document.querySelectorAll("link[data-view-css]").forEach((link) => {
    link.media = link.dataset.viewCss === view ? "all" : "not all";
  });
}

export function syncTabs(view) {
  document.querySelectorAll(".app-tabs a[data-route]").forEach((link) => {
    const active = link.dataset.route === view;
    link.classList.toggle("active", active);
    if (active) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}
