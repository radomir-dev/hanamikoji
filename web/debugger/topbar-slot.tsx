import { PanelsTopLeft, RotateCcw, Undo2 } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import type { DebuggerHandlers, Phase, SessionSnapshot } from "./types.ts";

const STATUS_TONE: Partial<Record<Phase, string>> = {
  human_action: "bg-accent-soft text-primary",
  human_choice: "bg-accent-soft text-primary",
  reveal_secret: "bg-accent-soft text-primary",
  game_over: "bg-success-soft text-suit-ink-5",
  error: "bg-danger-soft text-ink-red",
};

const RoundInfo = ({ session }: { session: SessionSnapshot }) => {
  const t = useT();
  return (
    <span className="mr-0.5 text-[11.5px] whitespace-nowrap text-text-2 max-sm:hidden">
      {t("debugger.roundInfo", {
        round: session.round,
        bot: session.bot.name,
        version: session.bot.version ? ` v${session.bot.version}` : "",
        timeout: session.timeout_s,
      })}
    </span>
  );
};

const StatusPill = ({ phase, status }: { phase: Phase; status: string }) => (
  <span
    className={cn(
      "inline-block min-w-0 rounded-full bg-raised px-3.5 py-1.5 text-center text-[12.5px] font-bold whitespace-nowrap text-foreground max-md:flex-1 max-md:truncate max-md:px-2 max-md:py-1 max-md:text-[11px] md:min-w-[180px]",
      STATUS_TONE[phase]
    )}
  >
    {status}
  </span>
);

const PanelsButton = ({ round, onOpenPanels }: { round: number; onOpenPanels?: () => void }) => {
  const t = useT();
  if (onOpenPanels === undefined) {
    return null;
  }
  return (
    <Button
      variant="outline"
      size="icon"
      className="max-md:size-8 md:hidden"
      title={t("game.log.roundTitle", { round })}
      aria-label={t("game.log.roundTitle", { round })}
      onClick={onOpenPanels}
    >
      <PanelsTopLeft />
    </Button>
  );
};

const TopbarActionButton = ({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) => (
  <Button
    variant="outline"
    className="max-md:size-8 max-md:px-0"
    title={label}
    aria-label={label}
    disabled={disabled}
    onClick={onClick}
  >
    {children}
  </Button>
);

const HistoryButtons = ({
  session,
  busy,
  handlers,
  onClick,
}: {
  session: SessionSnapshot;
  busy: boolean;
  handlers: DebuggerHandlers;
  onClick: () => void;
}) => {
  const t = useT();
  return (
    <>
      <TopbarActionButton label={t("common.undo")} disabled={!session.can_undo || busy} onClick={handlers.handleUndo}>
        <span className="max-md:hidden">{t("common.undo")}</span>
        <Undo2 className="hidden max-md:block" />
      </TopbarActionButton>
      <TopbarActionButton label={t("common.newGame")} disabled={busy} onClick={onClick}>
        <span className="max-md:hidden">{t("common.newGame")}</span>
        <RotateCcw className="hidden max-md:block" />
      </TopbarActionButton>
    </>
  );
};

export interface TopbarSlotProps {
  session: SessionSnapshot;
  phase: Phase;
  status: string;
  busy: boolean;
  handlers: DebuggerHandlers;
  onClick: () => void;
  onOpenPanels?: () => void;
}

export const TopbarSlot = ({ session, phase, status, busy, handlers, onClick, onOpenPanels }: TopbarSlotProps) => (
  <>
    <RoundInfo session={session} />
    <StatusPill phase={phase} status={status} />
    <PanelsButton round={session.round} onOpenPanels={onOpenPanels} />
    <HistoryButtons session={session} busy={busy} handlers={handlers} onClick={onClick} />
  </>
);
