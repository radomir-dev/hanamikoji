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

const TABS: { path: RoutePath; labelKey: MessageKey; views: RoutePath[] }[] = [
  { path: "/debugger", labelKey: "nav.debugger", views: ["/debugger"] },
  ...(import.meta.env.VITE_PUBLIC === "1"
    ? []
    : [
        {
          path: "/reviewer" as const,
          labelKey: "nav.reviewer" as const,
          views: ["/reviewer" as const, "/review" as const],
        },
      ]),
  { path: "/play", labelKey: "nav.play", views: ["/play"] },
  ...(import.meta.env.DEV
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
    className="mr-auto flex items-center gap-2.5 text-foreground no-underline"
    href={withBase("/debugger")}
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

const RouteTabs = ({ pathname, onNavigate }: { pathname: RoutePath; onNavigate: Navigate }) => {
  const t = useT();
  return (
    <nav className="flex gap-1 rounded-xl border border-line bg-raised p-1" aria-label={t("nav.tools")}>
      {TABS.map((tab) => {
        const active = tab.views.includes(pathname);
        return (
          <a
            key={tab.path}
            href={withBase(tab.path)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-lg px-4 py-1.5 text-[13px] font-semibold no-underline max-sm:px-3 max-sm:text-xs",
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
      className="w-[3.25rem] tabular-nums"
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
    <Button variant="outline" size="icon" title={t("nav.theme")} aria-label={t("nav.theme")} onClick={onToggle}>
      <Moon className="dark:hidden" />
      <Sun className="hidden dark:block" />
    </Button>
  );
};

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
    <LocaleToggle />
    <ThemeToggle onToggle={onToggleTheme} />
  </header>
);
