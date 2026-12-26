import { useState } from "react";
import { createPortal } from "react-dom";

import { NAV_SLOT_ID } from "@/components/app-nav.tsx";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

import { isActivePhase } from "./debugger-helpers.ts";
import type { DebuggerHandlers, Phase, SessionSnapshot } from "./types.ts";

const STATUS_TONE: Partial<Record<Phase, string>> = {
  human_action: "bg-accent-soft text-primary",
  human_choice: "bg-accent-soft text-primary",
  reveal_secret: "bg-accent-soft text-primary",
  game_over: "bg-success-soft text-suit-ink-5",
  error: "bg-danger-soft text-ink-red",
};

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

const RoundInfo = ({ session }: { session: SessionSnapshot }) => (
  <span className="mr-0.5 text-[11.5px] whitespace-nowrap text-text-2 max-sm:hidden">
    Runda {session.round} · {session.bot.name}
    {session.bot.version ? ` v${session.bot.version}` : ""} · limit {session.timeout_s} s
  </span>
);

const StatusPill = ({ phase, status }: { phase: Phase; status: string }) => (
  <span
    className={cn(
      "inline-block min-w-[180px] rounded-full bg-raised px-3.5 py-1.5 text-center text-[12.5px] font-bold whitespace-nowrap text-foreground",
      STATUS_TONE[phase]
    )}
  >
    {status}
  </span>
);

const TopbarSlot = ({
  session,
  phase,
  status,
  busy,
  handlers,
  onClick,
}: {
  session: SessionSnapshot;
  phase: Phase;
  status: string;
  busy: boolean;
  handlers: DebuggerHandlers;
  onClick: () => void;
}) => (
  <>
    <RoundInfo session={session} />
    <StatusPill phase={phase} status={status} />
    <Button variant="outline" disabled={!session.can_undo || busy} onClick={handlers.handleUndo}>
      Cofnij
    </Button>
    <Button variant="outline" disabled={busy} onClick={onClick}>
      Nowa gra
    </Button>
  </>
);

export const GameTopbar = ({ session, phase, status, busy, handlers }: GameTopbarProps) => {
  const { confirming, handleCancel, handleClick, handleConfirm } = useNewGameConfirm(phase, handlers.handleNewGame);
  const slot = document.querySelector(`#${NAV_SLOT_ID}`);
  return (
    <>
      {slot
        ? createPortal(
            <TopbarSlot
              session={session}
              phase={phase}
              status={status}
              busy={busy}
              handlers={handlers}
              onClick={handleClick}
            />,
            slot
          )
        : null}
      {confirming ? <ConfirmNewGame onCancel={handleCancel} onConfirm={handleConfirm} /> : null}
    </>
  );
};
