import { Eye, EyeOff, LogOut, RotateCcw } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";

import { NAV_SLOT_ID } from "@/components/app-nav.tsx";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { MessageKey } from "@/lib/i18n/messages-en.ts";
import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import type { PlayPhase, PlaySnapshot } from "./types.ts";

const STATUS: Record<PlayPhase, { labelKey: MessageKey; tone: string }> = {
  bot_turn: { labelKey: "play.status.bot_turn", tone: "bg-raised text-foreground" },
  human_action: { labelKey: "play.status.human_action", tone: "bg-accent-soft text-primary" },
  human_choice: { labelKey: "play.status.human_choice", tone: "bg-accent-soft text-primary" },
  round_end: { labelKey: "play.status.round_end", tone: "bg-accent-soft text-primary" },
  game_over: { labelKey: "play.status.game_over", tone: "bg-success-soft text-suit-ink-5" },
  error: { labelKey: "play.status.error", tone: "bg-danger-soft text-ink-red" },
};

const ConfirmEndGame = ({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) => {
  const t = useT();
  return (
    <Dialog
      open
      onOpenChange={(open: boolean) => {
        if (!open) {
          onCancel();
        }
      }}
    >
      <DialogContent showCloseButton={false} aria-modal="true" className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>{t("common.endGameConfirm")}</DialogTitle>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            {t("common.cancel")}
          </Button>
          <Button onClick={onConfirm}>{t("common.endGame")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const gameLabel = (snapshot: PlaySnapshot): string => {
  if (snapshot.opponent !== null) {
    return `${snapshot.bot.name} vs ${snapshot.opponent.name}`;
  }
  return `${snapshot.bot.name}${snapshot.bot.version ? ` v${snapshot.bot.version}` : ""}`;
};

const StatusPill = ({ status }: { status: { labelKey: MessageKey; tone: string } }) => {
  const t = useT();
  return (
    <span
      className={cn(
        "inline-block min-w-0 rounded-full px-3.5 py-1.5 text-center text-[12.5px] font-bold whitespace-nowrap max-md:flex-1 max-md:truncate max-md:px-2.5 max-md:py-1.5 max-md:text-xs md:min-w-[160px] short:min-w-0 short:px-2 short:py-1 short:text-[11px]",
        status.tone
      )}
    >
      {t(status.labelKey)}
    </span>
  );
};

const RevealButton = ({ revealed, onToggle }: { revealed: boolean; onToggle: () => void }) => {
  const t = useT();
  const label = t(revealed ? "play.reveal.hide" : "play.reveal.show");
  return (
    <Button
      variant="outline"
      size="icon"
      className="max-md:size-9"
      title={label}
      aria-label={label}
      aria-pressed={revealed}
      onClick={onToggle}
    >
      {revealed ? <EyeOff /> : <Eye />}
    </Button>
  );
};

const isActive = (phase: PlayPhase): boolean => phase !== "game_over" && phase !== "error";

interface TopbarSlotProps {
  snapshot: PlaySnapshot;
  status: { labelKey: MessageKey; tone: string };
  onClick: () => void;
  reveal: { revealed: boolean; onToggle: () => void };
}

const TopbarSlot = ({ snapshot, status, onClick, reveal }: TopbarSlotProps) => {
  const t = useT();
  const ended = !isActive(snapshot.phase);
  const label = t(ended ? "play.playAgain" : "common.endGame");
  return (
    <>
      <span className="mr-0.5 text-[11.5px] whitespace-nowrap text-text-2 max-sm:hidden short:hidden">
        {t("play.roundInfo", { round: snapshot.round, game: gameLabel(snapshot) })}
      </span>
      <StatusPill status={status} />
      {snapshot.mode === "bots" ? <RevealButton {...reveal} /> : null}
      <Button
        variant="outline"
        className="max-md:size-9 max-md:px-0 short:h-8 short:px-2 short:text-xs"
        title={label}
        aria-label={label}
        onClick={onClick}
      >
        <span className="max-md:hidden">{label}</span>
        {ended ? <RotateCcw className="hidden max-md:block" /> : <LogOut className="hidden max-md:block" />}
      </Button>
    </>
  );
};

const useEndGameControl = (phase: PlayPhase, onEndGame: () => void) => {
  const [confirming, setConfirming] = useState(false);
  const handleClick = () => {
    if (isActive(phase)) {
      setConfirming(true);
      return;
    }
    onEndGame();
  };
  return {
    confirming,
    handleClick,
    handleCancel: () => {
      setConfirming(false);
    },
    handleConfirm: () => {
      setConfirming(false);
      onEndGame();
    },
  };
};

interface PlayTopbarProps {
  snapshot: PlaySnapshot;
  busy: boolean;
  onNewGame: () => void;
  revealed: boolean;
  onToggleReveal: () => void;
}

export const PlayTopbar = ({ snapshot, busy, onNewGame, revealed, onToggleReveal }: PlayTopbarProps) => {
  const control = useEndGameControl(snapshot.phase, onNewGame);
  const slot = document.querySelector(`#${NAV_SLOT_ID}`);
  const status = busy ? STATUS.bot_turn : STATUS[snapshot.phase];
  const reveal = { revealed, onToggle: onToggleReveal };
  const slotProps = { snapshot, status, onClick: control.handleClick, reveal };
  return (
    <>
      {slot ? createPortal(<TopbarSlot {...slotProps} />, slot) : null}
      {control.confirming ? <ConfirmEndGame onCancel={control.handleCancel} onConfirm={control.handleConfirm} /> : null}
    </>
  );
};
