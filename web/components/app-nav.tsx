import { Menu, Moon, Sun } from "lucide-react";
import { useState } from "react";
import type { MouseEvent } from "react";

import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/locale.ts";
import type { Locale } from "@/lib/i18n/locale.ts";
import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { withBase } from "./base-path.ts";
import { MobileMenu } from "./mobile-menu.tsx";
import type { NavTab } from "./mobile-menu.tsx";
import type { RoutePath } from "./routing.ts";

export const NAV_SLOT_ID = "app-nav-slot";

type Navigate = (path: RoutePath) => void;

const TABS: NavTab[] = [
  { path: "/play", labelKey: "nav.play", views: ["/play"] },
  { path: "/debugger", labelKey: "nav.debugger", views: ["/debugger"] },
  ...(import.meta.env.VITE_PUBLIC === "1"
    ? []
    : [
        {
          path: "/reviewer" as const,
          labelKey: "nav.reviewer" as const,
          views: ["/reviewer" as const, "/review" as const],
          mobileHidden: true,
        },
      ]),
  ...(import.meta.env.DEV && import.meta.env.VITE_PUBLIC !== "1"
    ? [
        {
          path: "/artwork" as const,
          labelKey: "nav.artwork" as const,
          views: ["/artwork" as const],
          mobileHidden: true,
        },
      ]
    : []),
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
    className="mr-auto flex items-center gap-2.5 text-foreground no-underline max-md:mr-0 max-md:gap-1.5"
    href={withBase("/play")}
    onClick={(event) => {
      handleLinkClick(event, "/play", onNavigate);
    }}
  >
    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary font-serif text-[22px] text-primary-foreground shadow-md max-md:size-8 max-md:rounded-lg max-md:text-lg">
      花
    </span>
    <strong className="font-serif text-[19px] leading-tight max-md:hidden">Hanamikoji</strong>
  </a>
);

const RouteTabs = ({ pathname, onNavigate }: { pathname: RoutePath; onNavigate: Navigate }) => {
  const t = useT();
  return (
    <nav
      className="flex gap-1 rounded-xl border border-line bg-raised p-1 max-md:gap-0.5 max-md:p-0.5"
      aria-label={t("nav.tools")}
    >
      {TABS.map((tab) => {
        const active = tab.views.includes(pathname);
        return (
          <a
            key={tab.path}
            href={withBase(tab.path)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-lg px-4 py-1.5 text-[13px] font-semibold no-underline max-md:px-2 max-md:py-1 max-md:text-[11px] max-sm:px-3 max-sm:text-xs",
              tab.mobileHidden === true && "max-md:hidden",
              active ? "bg-surface text-primary shadow-sm" : "hover:bg-surface/60"
            )}
            onClick={(event) => {
              handleLinkClick(event, tab.path, onNavigate);
            }}
          >
            {t(tab.labelKey)}
          </a>
        );
      })}
    </nav>
  );
};

const LocaleToggle = () => {
  const { locale, setLocale } = useLocale();
  const t = useT();
  const next: Locale = locale === "en" ? "pl" : "en";
  return (
    <Button
      variant="outline"
      className="w-[3.25rem] tabular-nums max-md:h-8 max-md:w-9 max-md:px-0 max-md:text-xs"
      title={t("lang.switch")}
      aria-label={t("lang.switch")}
      onClick={() => {
        setLocale(next);
      }}
    >
      {locale.toUpperCase()}
    </Button>
  );
};

const ThemeToggle = ({ onToggle }: { onToggle: () => void }) => {
  const t = useT();
  return (
    <Button
      variant="outline"
      size="icon"
      className="max-md:size-8"
      title={t("nav.theme")}
      aria-label={t("nav.theme")}
      onClick={onToggle}
    >
      <Moon className="dark:hidden" />
      <Sun className="hidden dark:block" />
    </Button>
  );
};

const MobileMenuButton = ({ onClick }: { onClick: () => void }) => {
  const t = useT();
  return (
    <Button
      variant="outline"
      size="icon"
      className="max-md:size-8 md:hidden"
      title={t("nav.tools")}
      aria-label={t("nav.tools")}
      onClick={onClick}
    >
      <Menu />
    </Button>
  );
};

const TopHeader = ({
  pathname,
  onNavigate,
  onToggleTheme,
  onOpenMenu,
}: {
  pathname: RoutePath;
  onNavigate: Navigate;
  onToggleTheme: () => void;
  onOpenMenu: () => void;
}) => (
  <header className="mx-auto flex w-full max-w-[1460px] shrink-0 items-center gap-3.5 px-5 pt-3.5 pb-1 max-md:flex-nowrap max-md:gap-1 max-md:px-2 max-md:pt-2 max-md:pb-1 max-sm:gap-2 max-sm:px-2.5">
    <MobileMenuButton onClick={onOpenMenu} />
    <BrandLink onNavigate={onNavigate} />
    <div
      id={NAV_SLOT_ID}
      className="flex flex-wrap items-center gap-x-2.5 gap-y-2 empty:hidden max-md:min-w-0 max-md:flex-1 max-md:flex-nowrap max-md:justify-end max-md:gap-1"
    />
    <div className="flex items-center gap-3.5 max-md:hidden max-sm:gap-2">
      <RouteTabs pathname={pathname} onNavigate={onNavigate} />
      <LocaleToggle />
      <ThemeToggle onToggle={onToggleTheme} />
    </div>
  </header>
);

const MenuSettings = ({ onToggleTheme }: { onToggleTheme: () => void }) => (
  <>
    <LocaleToggle />
    <ThemeToggle onToggle={onToggleTheme} />
  </>
);

interface AppNavProps {
  pathname: RoutePath;
  onNavigate: Navigate;
  onToggleTheme: () => void;
}

export const AppNav = ({ pathname, onNavigate, onToggleTheme }: AppNavProps) => {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <>
      <TopHeader
        pathname={pathname}
        onNavigate={onNavigate}
        onToggleTheme={onToggleTheme}
        onOpenMenu={() => {
          setMenuOpen(true);
        }}
      />
      <MobileMenu
        open={menuOpen}
        onOpenChange={setMenuOpen}
        pathname={pathname}
        onNavigate={onNavigate}
        tabs={TABS}
        settings={<MenuSettings onToggleTheme={onToggleTheme} />}
      />
    </>
  );
};
