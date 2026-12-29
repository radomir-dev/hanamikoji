import type { ComponentType } from "react";

import { ArtworkRoute } from "../artwork/artwork-route.tsx";
import { DebuggerApp } from "../debugger/debugger-app.tsx";
import { PlayApp } from "../play/play-app.tsx";
import { ReviewerApp } from "../review/reviewer-app.tsx";

export type ViewName = "debugger" | "review" | "play" | "artwork";
export type RoutePath = "/debugger" | "/reviewer" | "/review" | "/play" | "/artwork";

export interface RouteEntry {
  view: ViewName;
  component: ComponentType;
}

export const ROUTES: Record<RoutePath, RouteEntry> = {
  "/debugger": { view: "debugger", component: DebuggerApp },
  "/reviewer": { view: "review", component: ReviewerApp },
  "/review": { view: "review", component: ReviewerApp },
  "/play": { view: "play", component: PlayApp },
  "/artwork": { view: "artwork", component: ArtworkRoute },
};

export const rawPath = (): string => window.location.pathname.replace(/\/+$/u, "") || "/";

export const isRoutePath = (value: string): value is RoutePath =>
  Object.hasOwn(ROUTES, value) && (import.meta.env.DEV || value !== "/artwork");

export const normalizedPath = (): RoutePath => {
  const raw = rawPath();
  return isRoutePath(raw) ? raw : "/debugger";
};
