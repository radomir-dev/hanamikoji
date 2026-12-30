import { lazy } from "react";
import type { ComponentType } from "react";

import { PlayApp } from "../play/play-app.tsx";
import { stripBase } from "./base-path.ts";

export type ViewName = "debugger" | "review" | "play" | "artwork";
export type RoutePath = "/debugger" | "/reviewer" | "/review" | "/play" | "/artwork";

export interface RouteEntry {
  view: ViewName;
  component: ComponentType;
}

const isPublic = import.meta.env.VITE_PUBLIC === "1";

const Hidden = () => null;

const Debugger = isPublic
  ? Hidden
  : lazy(async () => {
      const module = await import("../debugger/debugger-app.tsx");
      return { default: module.DebuggerApp };
    });

const Reviewer = isPublic
  ? Hidden
  : lazy(async () => {
      const module = await import("../review/reviewer-app.tsx");
      return { default: module.ReviewerApp };
    });

const Artwork =
  import.meta.env.DEV && !isPublic
    ? lazy(async () => {
        const module = await import("../artwork/artwork-route.tsx");
        return { default: module.ArtworkRoute };
      })
    : Hidden;

export const ROUTES: Record<RoutePath, RouteEntry> = {
  "/debugger": { view: "debugger", component: Debugger },
  "/reviewer": { view: "review", component: Reviewer },
  "/review": { view: "review", component: Reviewer },
  "/play": { view: "play", component: PlayApp },
  "/artwork": { view: "artwork", component: Artwork },
};

export const rawPath = (): string => stripBase(window.location.pathname);

export { withBase } from "./base-path.ts";

export const isRoutePath = (value: string): value is RoutePath => {
  if (!Object.hasOwn(ROUTES, value)) {
    return false;
  }
  if (value === "/artwork") {
    return import.meta.env.DEV && !isPublic;
  }
  if (isPublic && (value === "/debugger" || value === "/reviewer" || value === "/review")) {
    return false;
  }
  return true;
};

export const normalizedPath = (): RoutePath => {
  const raw = rawPath();
  return isRoutePath(raw) ? raw : "/play";
};
