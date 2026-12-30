import { useEffect } from "react";

import { withBase } from "./base-path.ts";
import { isRoutePath, normalizedPath, rawPath } from "./routing.ts";
import type { RoutePath } from "./routing.ts";

export const usePopstate = (onChange: (pathname: RoutePath) => void): void => {
  useEffect(() => {
    if (!isRoutePath(rawPath())) {
      history.replaceState(null, "", `${withBase("/play")}${window.location.search}`);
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
