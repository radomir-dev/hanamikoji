import { Moon, Sun } from "lucide-react";
import type { MouseEvent } from "react";

import { Button } from "@/components/ui/button";

import type { RoutePath } from "./routing.ts";

export const NAV_SLOT_ID = "app-nav-slot";

type Navigate = (path: RoutePath) => void;

const onLinkClick = (event: MouseEvent<HTMLAnchorElement>, path: RoutePath, onNavigate: Navigate): void => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
    return;
  }
  event.preventDefault();
  onNavigate(path);
};

const BrandLink = ({ onNavigate }: { onNavigate: Navigate }) => (
  <a
    className="app-brand"
    href="/debugger"
    data-route="debugger"
    onClick={(event) => {
      onLinkClick(event, "/debugger", onNavigate);
    }}
  >
    <span className="brand-mark">花</span>
    <strong>Hanamikoji</strong>
  </a>
);

const RouteTabs = ({ onNavigate }: { onNavigate: Navigate }) => (
  <nav className="app-tabs" aria-label="Narzędzia">
    <a
      href="/debugger"
      data-route="debugger"
      onClick={(event) => {
        onLinkClick(event, "/debugger", onNavigate);
      }}
    >
      Debugger
    </a>
    <a
      href="/reviewer"
      data-route="review"
      onClick={(event) => {
        onLinkClick(event, "/reviewer", onNavigate);
      }}
    >
      Reviewer
    </a>
  </nav>
);

const ThemeToggle = ({ onToggle }: { onToggle: () => void }) => (
  <Button
    variant="outline"
    size="icon"
    className="theme-toggle"
    title="Przełącz motyw"
    aria-label="Przełącz motyw"
    onClick={onToggle}
  >
    <Moon className="to-dark" />
    <Sun className="to-light" />
  </Button>
);

export const AppNav = ({ onNavigate, onToggleTheme }: { onNavigate: Navigate; onToggleTheme: () => void }) => (
  <header className="app-nav">
    <BrandLink onNavigate={onNavigate} />
    <div id={NAV_SLOT_ID} className="app-nav-slot" />
    <RouteTabs onNavigate={onNavigate} />
    <ThemeToggle onToggle={onToggleTheme} />
  </header>
);
