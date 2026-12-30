import { Moon, Sun } from "lucide-react";
import type { MouseEvent } from "react";

import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/locale.ts";
import type { Locale } from "@/lib/i18n/locale.ts";
import type { MessageKey } from "@/lib/i18n/messages-en.ts";
import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { withBase } from "./base-path.ts";
import type { RoutePath } from "./routing.ts";

export const NAV_SLOT_ID = "app-nav-slot";

type Navigate = (path: RoutePath) => void;

interface NavTab {
  path: RoutePath;
  labelKey: MessageKey;
  views: RoutePath[];
}

const TABS: NavTab[] = [
  { path: "/play", labelKey: "nav.play", views: ["/play"] },
  ...(import.meta.env.VITE_PUBLIC === "1"
    ? []
    : [{ path: "/debugger" as const, labelKey: "nav.debugger" as const, views: ["/debugger" as const] }]),
  ...(import.meta.env.VITE_PUBLIC === "1"
    ? []
    : [
        {
          path: "/reviewer" as const,
          labelKey: "nav.reviewer" as const,
          views: ["/reviewer" as const, "/review" as const],
        },
      ]),
  ...(import.meta.env.DEV && import.meta.env.VITE_PUBLIC !== "1"
    ? [{ path: "/artwork" as const, labelKey: "nav.artwork" as const, views: ["/artwork" as const] }]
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
    className="mr-auto flex items-center gap-2.5 text-foreground no-underline max-md:mr-0 max-md:gap-1.5 short:gap-1.5"
    href={withBase("/play")}
    onClick={(event) => {
      handleLinkClick(event, "/play", onNavigate);
    }}
  >
    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary font-serif text-[22px] text-primary-foreground shadow-md max-md:size-8 max-md:rounded-lg max-md:text-lg short:size-8 short:rounded-lg short:text-lg">
      花
    </span>
    <strong className="font-serif text-[19px] leading-tight max-md:hidden short:text-base">Hanamikoji</strong>
  </a>
);

const RouteTabs = ({ pathname, onNavigate }: { pathname: RoutePath; onNavigate: Navigate }) => {
  const t = useT();
  return (
    <nav className="hidden gap-1 rounded-xl border border-line bg-raised p-1 md:flex" aria-label={t("nav.tools")}>
      {TABS.map((tab) => {
        const active = tab.views.includes(pathname);
        return (
          <a
            key={tab.path}
            href={withBase(tab.path)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-lg px-4 py-1.5 text-[13px] font-semibold no-underline",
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
      className="w-[3.25rem] tabular-nums max-md:h-9 max-md:w-10 max-md:px-0 max-md:text-[13px] short:h-8 short:w-9"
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
      className="max-md:size-9 short:size-8"
      title={t("nav.theme")}
      aria-label={t("nav.theme")}
      onClick={onToggle}
    >
      <Moon className="dark:hidden" />
      <Sun className="hidden dark:block" />
    </Button>
  );
};

const TopHeader = ({
  pathname,
  onNavigate,
  onToggleTheme,
}: {
  pathname: RoutePath;
  onNavigate: Navigate;
  onToggleTheme: () => void;
}) => (
  <header className="mx-auto flex w-full max-w-[1460px] shrink-0 items-center gap-3.5 px-5 pt-3.5 pb-1 max-md:flex-nowrap max-md:gap-1 max-md:px-2 max-md:pt-2 max-md:pb-1 max-sm:gap-2 max-sm:px-2.5 short:gap-2 short:px-2 short:py-1">
    <BrandLink onNavigate={onNavigate} />
    <div
      id={NAV_SLOT_ID}
      className="flex flex-wrap items-center gap-x-2.5 gap-y-2 empty:hidden max-md:min-w-0 max-md:flex-1 max-md:flex-nowrap max-md:justify-end max-md:gap-1"
    />
    {TABS.length > 1 ? <RouteTabs pathname={pathname} onNavigate={onNavigate} /> : null}
    <div className="flex items-center gap-3.5 max-md:gap-1 short:gap-1">
      <LocaleToggle />
      <ThemeToggle onToggle={onToggleTheme} />
    </div>
  </header>
);

interface AppNavProps {
  pathname: RoutePath;
  onNavigate: Navigate;
  onToggleTheme: () => void;
}

export const AppNav = ({ pathname, onNavigate, onToggleTheme }: AppNavProps) => (
  <TopHeader pathname={pathname} onNavigate={onNavigate} onToggleTheme={onToggleTheme} />
);
