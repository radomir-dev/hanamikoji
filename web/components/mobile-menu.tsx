import type { MouseEvent, ReactNode } from "react";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { MessageKey } from "@/lib/i18n/messages-en.ts";
import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { withBase } from "./base-path.ts";
import type { RoutePath } from "./routing.ts";

export interface NavTab {
  path: RoutePath;
  labelKey: MessageKey;
  views: RoutePath[];
  mobileHidden?: boolean;
}

interface MobileMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pathname: RoutePath;
  onNavigate: (path: RoutePath) => void;
  tabs: readonly NavTab[];
  settings: ReactNode;
}

const MenuLink = ({
  tab,
  active,
  onPick,
}: {
  tab: NavTab;
  active: boolean;
  onPick: (event: MouseEvent<HTMLAnchorElement>, path: RoutePath) => void;
}) => {
  const t = useT();
  return (
    <a
      href={withBase(tab.path)}
      aria-current={active ? "page" : undefined}
      className={cn(
        "rounded-lg px-3 py-2 text-sm font-semibold no-underline",
        active ? "bg-raised text-primary" : "text-foreground hover:bg-raised/60"
      )}
      onClick={(event) => {
        onPick(event, tab.path);
      }}
    >
      {t(tab.labelKey)}
    </a>
  );
};

const MenuLinks = ({
  pathname,
  tabs,
  onPick,
}: {
  pathname: RoutePath;
  tabs: readonly NavTab[];
  onPick: (event: MouseEvent<HTMLAnchorElement>, path: RoutePath) => void;
}) => {
  const t = useT();
  return (
    <nav className="flex flex-col gap-1" aria-label={t("nav.tools")}>
      {tabs.map((tab) => (
        <MenuLink key={tab.path} tab={tab} active={tab.views.includes(pathname)} onPick={onPick} />
      ))}
    </nav>
  );
};

export const MobileMenu = ({ open, onOpenChange, pathname, onNavigate, tabs, settings }: MobileMenuProps) => {
  const t = useT();
  const handlePick = (event: MouseEvent<HTMLAnchorElement>, path: RoutePath): void => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    onOpenChange(false);
    onNavigate(path);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-slot="mobile-menu"
        className="fixed top-0 left-0 z-50 flex h-dvh w-[min(82vw,320px)] max-w-none translate-x-0 translate-y-0 flex-col gap-3 rounded-none rounded-r-2xl border-r border-line bg-surface p-4 text-foreground shadow-card"
      >
        <DialogHeader>
          <DialogTitle className="font-serif text-lg font-semibold">{t("nav.tools")}</DialogTitle>
        </DialogHeader>
        <MenuLinks pathname={pathname} tabs={tabs} onPick={handlePick} />
        <div className="mt-auto flex items-center gap-2 border-t border-line pt-3">{settings}</div>
      </DialogContent>
    </Dialog>
  );
};
