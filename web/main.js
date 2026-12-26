import { mount as mountDebugger } from "./debugger/app.js";
import { mount as mountReview } from "./review/app.js";

const ROUTES = {
  "/debugger": { view: "debugger", mount: mountDebugger },
  "/reviewer": { view: "review", mount: mountReview },
  "/review": { view: "review", mount: mountReview },
};
const viewEl = document.getElementById("view");
let cleanup = null;
let ticket = 0;

function toggleTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem("hanamikoji-theme", next); } catch { /* storage unavailable */ }
}

function setViewCss(view) {
  document.querySelectorAll("link[data-view-css]").forEach((link) => {
    link.media = link.dataset.viewCss === view ? "all" : "not all";
  });
}

function setActiveRoute(view) {
  document.querySelectorAll(".app-tabs a[data-route]").forEach((link) => {
    const active = link.dataset.route === view;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

async function renderRoute() {
  let path = window.location.pathname.replace(/\/+$/, "") || "/";
  if (!ROUTES[path]) {
    path = "/debugger";
    history.replaceState(null, "", path);
  }
  const route = ROUTES[path];
  const currentTicket = ++ticket;
  if (cleanup) {
    cleanup();
    cleanup = null;
  }
  setViewCss(route.view);
  setActiveRoute(route.view);
  viewEl.innerHTML = `<div class="loading">Ładowanie…</div>`;
  const result = await route.mount(viewEl);
  if (currentTicket !== ticket) {
    if (typeof result === "function") result();
    return;
  }
  cleanup = typeof result === "function" ? result : null;
}

document.addEventListener("click", (event) => {
  if (event.target.closest("[data-theme-toggle]")) {
    toggleTheme();
    return;
  }
  const link = event.target.closest("a[data-route]");
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const path = link.getAttribute("href");
  if (path === window.location.pathname) return;
  history.pushState(null, "", path);
  renderRoute();
});
window.addEventListener("popstate", renderRoute);
renderRoute();
