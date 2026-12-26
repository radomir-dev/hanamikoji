import { useEffect, useLayoutEffect } from "react";

import { ROUTES, isRoutePath, normalizedPath, rawPath, setViewCss, syncTabs } from "./routing.ts";
import type { RoutePath } from "./routing.ts";

export const usePopstate = (onChange: (pathname: RoutePath) => void): void => {
  useEffect(() => {
    if (!isRoutePath(rawPath())) {
      history.replaceState(null, "", `/debugger${window.location.search}`);
    }
    const onPop = () => {
      onChange(normalizedPath());
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
    };
  }, []);
};

export const useRouteView = (pathname: RoutePath): void => {
  useLayoutEffect(() => {
    const route = ROUTES[pathname];
    setViewCss(route.view);
    syncTabs(route.view);
  }, [pathname]);
};
