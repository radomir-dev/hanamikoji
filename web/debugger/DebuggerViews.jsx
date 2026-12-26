import { SetupForm } from "./SetupForm.jsx";
import { TableScene } from "./GameTable.jsx";
import { Prompt } from "./Prompt.jsx";
import { BoxPanel, HiddenPanel, RoundLog } from "./SidePanels.jsx";

export function FatalErrorScreen({ fatalError, onNewGame }) {
  return (
    <div className="setup-shell">
      <section className="setup-card">
        <p className="eyebrow">Głęboki link</p>
        <h1>Nie udało się odtworzyć stanu</h1>
        <p className="form-error" role="alert">
          {fatalError}
        </p>
        <div className="prompt-actions">
          <button type="button" className="primary" onClick={onNewGame}>
            Nowa gra
          </button>
        </div>
      </section>
    </div>
  );
}

export function SetupScreen({ ctx, actions }) {
  return (
    <div className="setup-shell">
      <SetupForm
        setupHand={ctx.setupHand}
        setupBot={ctx.effectiveBot}
        bots={ctx.bots}
        setupFirst={ctx.firstParam}
        busy={ctx.busy}
        formError={ctx.formError}
        nextRound={false}
        onAdd={actions.addHandCard}
        onRemove={actions.removeHandCard}
        onBotChange={actions.onBotChange}
        onFirstChange={actions.onFirstChange}
        onStart={actions.startGame}
      />
    </div>
  );
}

function RoundSetupModal({ ctx, actions }) {
  const session = ctx.session;
  return (
    <div className="modal-backdrop">
      <div className="modal" role="dialog" aria-modal="true">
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
          onAdd={actions.addHandCard}
          onRemove={actions.removeHandCard}
          onBotChange={() => {}}
          onFirstChange={() => {}}
          onStart={actions.startGame}
        />
      </div>
    </div>
  );
}

function GameTopbar({ session, phase, status, busy, handlers }) {
  return (
    <header className="topbar">
      <div className="topbar-right">
        <span className="round-tag">
          Runda {session.round} · {session.bot.name}
          {session.bot.version ? ` v${session.bot.version}` : ""} · limit {session.timeout_s} s
        </span>
        <span className={`status-pill phase-${phase}`}>{status}</span>
        <button type="button" className="ghost" disabled={!session.can_undo || busy} onClick={handlers.onUndo}>
          Cofnij
        </button>
        <button type="button" className="ghost" disabled={busy} onClick={handlers.onNewGame}>
          Nowa gra
        </button>
      </div>
    </header>
  );
}

function TableColumn({ session, ui, handlers }) {
  return (
    <main className="table-column">
      <TableScene session={session} />
      <Prompt session={session} ui={ui} handlers={handlers} />
    </main>
  );
}

function SideColumn({ session }) {
  return (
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
}

export function GameScreen({ ctx, status, ui, actions }) {
  const session = ctx.session;
  const phase = session.phase;
  return (
    <div className="game-shell">
      <GameTopbar session={session} phase={phase} status={status} busy={ctx.busy} handlers={actions.handlers} />
      <div className="workspace">
        <TableColumn session={session} ui={ui} handlers={actions.handlers} />
        <SideColumn session={session} />
      </div>
      {phase === "setup" ? <RoundSetupModal ctx={ctx} actions={actions} /> : null}
    </div>
  );
}
