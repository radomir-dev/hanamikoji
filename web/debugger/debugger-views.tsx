import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";

import type { DebuggerContext } from "./debugger-context.ts";
import { TableScene } from "./game-table.tsx";
import { GameTopbar } from "./game-topbar.tsx";
import { Prompt } from "./prompt.tsx";
import { SetupForm } from "./setup-form.tsx";
import { BoxPanel, HiddenPanel, RoundLog } from "./side-panels.tsx";
import type { DebuggerActions, DebuggerHandlers, SessionSnapshot, UiState } from "./types.ts";

export const FatalErrorScreen = ({ fatalError, onNewGame }: { fatalError: string; onNewGame: () => void }) => (
  <div className="setup-shell">
    <section className="setup-card">
      <p className="eyebrow">Głęboki link</p>
      <h1>Nie udało się odtworzyć stanu</h1>
      <p className="form-error" role="alert">
        {fatalError}
      </p>
      <div className="prompt-actions">
        <Button onClick={onNewGame}>Nowa gra</Button>
      </div>
    </section>
  </div>
);

export const SetupScreen = ({ ctx, actions }: { ctx: DebuggerContext; actions: DebuggerActions }) => (
  <div className="setup-shell">
    <SetupForm
      setupHand={ctx.setupHand}
      setupBot={ctx.effectiveBot}
      bots={ctx.bots}
      setupFirst={ctx.firstParam}
      busy={ctx.busy}
      formError={ctx.formError}
      nextRound={false}
      onAdd={actions.handleAddHandCard}
      onRemove={actions.handleRemoveHandCard}
      onBotChange={actions.handleBotChange}
      onFirstChange={actions.handleFirstChange}
      onStart={actions.handleStartGame}
    />
  </div>
);

interface RoundSetupModalProps {
  ctx: DebuggerContext;
  actions: DebuggerActions;
  session: SessionSnapshot;
}

const RoundSetupModal = ({ ctx, actions, session }: RoundSetupModalProps) => (
  <Dialog open disablePointerDismissal>
    <DialogContent
      showCloseButton={false}
      aria-modal="true"
      className="max-h-[calc(100vh-44px)] w-[calc(100%-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-[790px]"
    >
      <SetupForm
        setupHand={ctx.setupHand}
        setupBot={ctx.effectiveBot}
        bots={ctx.bots}
        setupFirst={ctx.firstParam}
        busy={ctx.busy}
        formError={ctx.formError}
        nextRound
        round={session.round}
        firstPlayer={session.first_player}
        onAdd={actions.handleAddHandCard}
        onRemove={actions.handleRemoveHandCard}
        onBotChange={actions.handleBotChange}
        onFirstChange={actions.handleFirstChange}
        onStart={actions.handleStartGame}
      />
    </DialogContent>
  </Dialog>
);

const TableColumn = ({
  session,
  ui,
  handlers,
}: {
  session: SessionSnapshot;
  ui: UiState;
  handlers: DebuggerHandlers;
}) => (
  <main className="workspace-main">
    <TableScene session={session} />
    <Prompt session={session} ui={ui} handlers={handlers} />
  </main>
);

const SideColumn = ({ session }: { session: SessionSnapshot }) => (
  <aside className="side-panel">
    <BoxPanel session={session} />
    <HiddenPanel session={session} />
    <section className="side-section">
      <div className="section-title">
        <h2>Log rundy {session.round}</h2>
        <span className="table-hint">{session.first_player === 0 ? "Przeciwnik" : "Bot"} zaczyna</span>
      </div>
      <div className="log-scroll">
        <RoundLog session={session} />
      </div>
    </section>
  </aside>
);

export const GameScreen = ({
  ctx,
  status,
  ui,
  actions,
}: {
  ctx: DebuggerContext;
  status: string;
  ui: UiState;
  actions: DebuggerActions;
}) => {
  const { session } = ctx;
  if (!session) {
    return null;
  }
  const { phase } = session;
  return (
    <div className="game-shell">
      <GameTopbar session={session} phase={phase} status={status} busy={ctx.busy} handlers={actions.handlers} />
      <div className="workspace">
        <TableColumn session={session} ui={ui} handlers={actions.handlers} />
        <SideColumn session={session} />
      </div>
      {phase === "setup" ? <RoundSetupModal ctx={ctx} actions={actions} session={session} /> : null}
    </div>
  );
};
