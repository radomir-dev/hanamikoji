import type { ComponentType } from "react";

import { DebuggerApp } from "../debugger/debugger-app.tsx";
import { ReviewerApp } from "../review/reviewer-app.tsx";

export type ViewName = "debugger" | "review";
export type RoutePath = "/debugger" | "/reviewer" | "/review";

export interface RouteEntry {
  view: ViewName;
  component: ComponentType;
}

export const ROUTES: Record<RoutePath, RouteEntry> = {
  "/debugger": { view: "debugger", component: DebuggerApp },
  "/reviewer": { view: "review", component: ReviewerApp },
  "/review": { view: "review", component: ReviewerApp },
};

export const rawPath = (): string => window.location.pathname.replace(/\/+$/u, "") || "/";

export const isRoutePath = (value: string): value is RoutePath => Object.hasOwn(ROUTES, value);

export const normalizedPath = (): RoutePath => {
  const raw = rawPath();
  return isRoutePath(raw) ? raw : "/debugger";
};
