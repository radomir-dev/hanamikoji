import { useState } from "react";
import { createPortal } from "react-dom";

import { NAV_SLOT_ID } from "@/components/app-nav.tsx";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

import type { PlayPhase, PlaySnapshot } from "./types.ts";

const STATUS: Record<PlayPhase, { label: string; tone: string }> = {
  bot_turn: { label: "Bot myśli", tone: "bg-raised text-foreground" },
  human_action: { label: "Twoja tura", tone: "bg-accent-soft text-primary" },
  human_choice: { label: "Odpowiedz na ofertę", tone: "bg-accent-soft text-primary" },
  round_end: { label: "Koniec rundy", tone: "bg-accent-soft text-primary" },
  game_over: { label: "Koniec gry", tone: "bg-success-soft text-suit-ink-5" },
  error: { label: "Błąd bota", tone: "bg-danger-soft text-ink-red" },
};

const ConfirmNewGame = ({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) => (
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
        <DialogTitle>Porzucić trwającą partię i ustawić nową?</DialogTitle>
      </DialogHeader>
      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          Anuluj
        </Button>
        <Button onClick={onConfirm}>Nowa gra</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

const gameLabel = (snapshot: PlaySnapshot): string => {
  if (snapshot.opponent !== null) {
    return `${snapshot.bot.name} vs ${snapshot.opponent.name}`;
  }
  return `${snapshot.bot.name}${snapshot.bot.version ? ` v${snapshot.bot.version}` : ""}`;
};

const TopbarSlot = ({
  snapshot,
  busy,
  status,
  onClick,
}: {
  snapshot: PlaySnapshot;
  busy: boolean;
  status: { label: string; tone: string };
  onClick: () => void;
}) => (
  <>
    <span className="mr-0.5 text-[11.5px] whitespace-nowrap text-text-2 max-sm:hidden">
      Runda {snapshot.round} · {gameLabel(snapshot)}
    </span>
    <span
      className={cn(
        "inline-block min-w-[160px] rounded-full px-3.5 py-1.5 text-center text-[12.5px] font-bold whitespace-nowrap",
        status.tone
      )}
    >
      {status.label}
    </span>
    <Button variant="outline" disabled={busy} onClick={onClick}>
      Nowa gra
    </Button>
  </>
);

const isActive = (phase: PlayPhase): boolean => phase !== "game_over" && phase !== "error";

const useNewGameControl = (phase: PlayPhase, busy: boolean, onNewGame: () => void) => {
  const [confirming, setConfirming] = useState(false);
  const handleClick = () => {
    if (busy) {
      return;
    }
    if (isActive(phase)) {
      setConfirming(true);
      return;
    }
    onNewGame();
  };
  return {
    confirming,
    handleClick,
    handleCancel: () => {
      setConfirming(false);
    },
    handleConfirm: () => {
      setConfirming(false);
      onNewGame();
    },
  };
};

export const PlayTopbar = ({
  snapshot,
  busy,
  onNewGame,
}: {
  snapshot: PlaySnapshot;
  busy: boolean;
  onNewGame: () => void;
}) => {
  const control = useNewGameControl(snapshot.phase, busy, onNewGame);
  const slot = document.querySelector(`#${NAV_SLOT_ID}`);
  const status = busy ? STATUS.bot_turn : STATUS[snapshot.phase];
  return (
    <>
      {slot
        ? createPortal(
            <TopbarSlot snapshot={snapshot} busy={busy} status={status} onClick={control.handleClick} />,
            slot
          )
        : null}
      {control.confirming ? <ConfirmNewGame onCancel={control.handleCancel} onConfirm={control.handleConfirm} /> : null}
    </>
  );
};
