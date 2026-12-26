import { useState } from "react";
import { createPortal } from "react-dom";

import { NAV_SLOT_ID } from "@/components/app-nav.tsx";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import { isActivePhase } from "./debugger-helpers.ts";
import type { DebuggerHandlers, Phase, SessionSnapshot } from "./types.ts";

const ConfirmNewGame = ({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) => {
  const handleOpenChange = (open: boolean) => {
    if (!open) {
      onCancel();
    }
  };
  return (
    <Dialog open onOpenChange={handleOpenChange}>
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
};

const useNewGameConfirm = (phase: Phase, onNewGame: () => void) => {
  const [confirming, setConfirming] = useState(false);
  const handleClick = () => {
    if (isActivePhase(phase)) {
      setConfirming(true);
      return;
    }
    onNewGame();
  };
  const handleConfirm = () => {
    setConfirming(false);
    onNewGame();
  };
  const handleCancel = () => {
    setConfirming(false);
  };
  return { confirming, handleCancel, handleClick, handleConfirm };
};

interface GameTopbarProps {
  session: SessionSnapshot;
  phase: Phase;
  status: string;
  busy: boolean;
  handlers: DebuggerHandlers;
}

export const GameTopbar = ({ session, phase, status, busy, handlers }: GameTopbarProps) => {
  const { confirming, handleCancel, handleClick, handleConfirm } = useNewGameConfirm(phase, handlers.handleNewGame);
  const slot = document.querySelector(`#${NAV_SLOT_ID}`);
  return (
    <>
      {slot
        ? createPortal(
            <>
              <span className="round-tag">
                Runda {session.round} · {session.bot.name}
                {session.bot.version ? ` v${session.bot.version}` : ""} · limit {session.timeout_s} s
              </span>
              <span className={`status-pill phase-${phase}`}>{status}</span>
              <Button variant="outline" disabled={!session.can_undo || busy} onClick={handlers.handleUndo}>
                Cofnij
              </Button>
              <Button variant="outline" disabled={busy} onClick={handleClick}>
                Nowa gra
              </Button>
            </>,
            slot
          )
        : null}
      {confirming ? <ConfirmNewGame onCancel={handleCancel} onConfirm={handleConfirm} /> : null}
    </>
  );
};
