import { useEffect } from "react";

import { ROUTES, normalizedPath, rawPath, setViewCss, syncTabs } from "./routing.js";

export function usePopstate(onChange) {
  useEffect(() => {
    if (!ROUTES[rawPath()]) {
      history.replaceState(null, "", `/debugger${window.location.search}`);
    }
    const onPop = () => onChange(normalizedPath());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
}

export function useRouteView(pathname) {
  useEffect(() => {
    const route = ROUTES[pathname];
    setViewCss(route.view);
    syncTabs(route.view);
  }, [pathname]);
}
