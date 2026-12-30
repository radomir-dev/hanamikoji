import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { HiddenPanel } from "./hidden-panel.tsx";
import { PROMPT_CLASS } from "./prompt.tsx";
import { RoundLog } from "./round-log.tsx";
import type { SessionSnapshot } from "./types.ts";

type PanelTab = "hidden" | "log";

const TabButton = ({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) => (
  <button
    type="button"
    role="tab"
    aria-selected={active}
    className={cn(
      "rounded-md px-2 py-1 text-xs font-semibold",
      active ? "bg-raised text-primary" : "text-text-2 hover:bg-raised/60"
    )}
    onClick={onClick}
  >
    {label}
  </button>
);

const PanelTabs = ({ round, tab, onTab }: { round: number; tab: PanelTab; onTab: (tab: PanelTab) => void }) => {
  const t = useT();
  return (
    <div className="flex gap-1" role="tablist">
      <TabButton
        active={tab === "hidden"}
        label={t("debugger.hidden.title")}
        onClick={() => {
          onTab("hidden");
        }}
      />
      <TabButton
        active={tab === "log"}
        label={t("game.log.roundTitle", { round })}
        onClick={() => {
          onTab("log");
        }}
      />
    </div>
  );
};

export const MobilePanels = ({ session, onClose }: { session: SessionSnapshot; onClose: () => void }) => {
  const t = useT();
  const [tab, setTab] = useState<PanelTab>("hidden");
  return (
    <section className={cn(PROMPT_CLASS, "md:hidden")}>
      <div className="flex items-center justify-between gap-2">
        <h2>{t("debugger.mobile.panelsTitle")}</h2>
        <Button variant="outline" className="max-md:h-7 max-md:px-2 max-md:text-xs" onClick={onClose}>
          {t("debugger.mobile.close")}
        </Button>
      </div>
      <PanelTabs round={session.round} tab={tab} onTab={setTab} />
      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
        {tab === "hidden" ? <HiddenPanel session={session} /> : <RoundLog session={session} />}
      </div>
    </section>
  );
};
