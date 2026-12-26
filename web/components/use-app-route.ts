import { useEffect } from "react";

import { ROUTES, normalizedPath, rawPath, setViewCss, syncTabs } from "./routing.ts";

export const usePopstate = (onChange) => {
  useEffect(() => {
    if (!ROUTES[rawPath()]) {
      history.replaceState(null, "", `/debugger${window.location.search}`);
    }
    const onPop = () => onChange(normalizedPath());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
};

export const useRouteView = (pathname) => {
  useEffect(() => {
    const route = ROUTES[pathname];
    setViewCss(route.view);
    syncTabs(route.view);
  }, [pathname]);
};
