import { useState } from "react";
import { createPortal } from "react-dom";

import { NAV_SLOT_ID } from "@/components/app-nav.tsx";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useT } from "@/lib/i18n/use-t.ts";

import { needsNewGameConfirm } from "./debugger-helpers.ts";
import { TopbarSlot } from "./topbar-slot.tsx";
import type { DebuggerHandlers, SessionSnapshot } from "./types.ts";

const ConfirmNewGame = ({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) => {
  const t = useT();
  const handleOpenChange = (open: boolean) => {
    if (!open) {
      onCancel();
    }
  };
  return (
    <Dialog open onOpenChange={handleOpenChange}>
      <DialogContent showCloseButton={false} aria-modal="true" className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>{t("common.abandonConfirm")}</DialogTitle>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            {t("common.cancel")}
          </Button>
          <Button onClick={onConfirm}>{t("common.newGame")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const useNewGameConfirm = (session: SessionSnapshot, onNewGame: () => void) => {
  const [confirming, setConfirming] = useState(false);
  const handleClick = () => {
    if (needsNewGameConfirm(session)) {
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
  status: string;
  busy: boolean;
  handlers: DebuggerHandlers;
  onOpenPanels?: () => void;
}

export const GameTopbar = ({ session, status, busy, handlers, onOpenPanels }: GameTopbarProps) => {
  const { confirming, handleCancel, handleClick, handleConfirm } = useNewGameConfirm(session, handlers.handleNewGame);
  const slot = document.querySelector(`#${NAV_SLOT_ID}`);
  return (
    <>
      {slot
        ? createPortal(
            <TopbarSlot
              session={session}
              phase={session.phase}
              status={status}
              busy={busy}
              handlers={handlers}
              onClick={handleClick}
              onOpenPanels={onOpenPanels}
            />,
            slot
          )
        : null}
      {confirming ? <ConfirmNewGame onCancel={handleCancel} onConfirm={handleConfirm} /> : null}
    </>
  );
};
