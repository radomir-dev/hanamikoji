import { Moon, Sun } from "lucide-react";
import type { MouseEvent } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { RoutePath } from "./routing.ts";

export const NAV_SLOT_ID = "app-nav-slot";

type Navigate = (path: RoutePath) => void;

const TABS: { path: RoutePath; label: string; views: RoutePath[] }[] = [
  { path: "/debugger", label: "Debugger", views: ["/debugger"] },
  { path: "/reviewer", label: "Reviewer", views: ["/reviewer", "/review"] },
  { path: "/play", label: "Gra", views: ["/play"] },
  ...(import.meta.env.DEV ? [{ path: "/artwork" as const, label: "Grafiki", views: ["/artwork" as const] }] : []),
];

const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>, path: RoutePath, onNavigate: Navigate): void => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
    return;
  }
  event.preventDefault();
  onNavigate(path);
};

const BrandLink = ({ onNavigate }: { onNavigate: Navigate }) => (
  <a
    className="mr-auto flex items-center gap-2.5 text-foreground no-underline"
    href="/debugger"
    onClick={(event) => {
      handleLinkClick(event, "/debugger", onNavigate);
    }}
  >
    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary font-serif text-[22px] text-primary-foreground shadow-md">
      花
    </span>
    <strong className="font-serif text-[19px] leading-tight">Hanamikoji</strong>
  </a>
);

const RouteTabs = ({ pathname, onNavigate }: { pathname: RoutePath; onNavigate: Navigate }) => (
  <nav className="flex gap-1 rounded-xl border border-line bg-raised p-1" aria-label="Narzędzia">
    {TABS.map((tab) => {
      const active = tab.views.includes(pathname);
      return (
        <a
          key={tab.path}
          href={tab.path}
          aria-current={active ? "page" : undefined}
          className={cn(
            "rounded-lg px-4 py-1.5 text-[13px] font-semibold no-underline max-sm:px-3 max-sm:text-xs",
            active ? "bg-surface text-primary shadow-sm" : "hover:bg-surface/60"
          )}
          onClick={(event) => {
            handleLinkClick(event, tab.path, onNavigate);
          }}
        >
          {tab.label}
        </a>
      );
    })}
  </nav>
);

const ThemeToggle = ({ onToggle }: { onToggle: () => void }) => (
  <Button variant="outline" size="icon" title="Przełącz motyw" aria-label="Przełącz motyw" onClick={onToggle}>
    <Moon className="dark:hidden" />
    <Sun className="hidden dark:block" />
  </Button>
);

export const AppNav = ({
  pathname,
  onNavigate,
  onToggleTheme,
}: {
  pathname: RoutePath;
  onNavigate: Navigate;
  onToggleTheme: () => void;
}) => (
  <header className="mx-auto flex w-full max-w-[1460px] items-center gap-3.5 px-5 pt-3.5 pb-1 max-sm:gap-2 max-sm:px-2.5">
    <BrandLink onNavigate={onNavigate} />
    <div id={NAV_SLOT_ID} className="flex flex-wrap items-center gap-x-2.5 gap-y-2" />
    <RouteTabs pathname={pathname} onNavigate={onNavigate} />
    <ThemeToggle onToggle={onToggleTheme} />
  </header>
);
