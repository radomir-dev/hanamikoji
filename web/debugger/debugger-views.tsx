import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useT } from "@/lib/i18n/use-t.ts";

import type { DebuggerContext } from "./debugger-context.ts";
import { TableScene } from "./game-table.tsx";
import { GameTopbar } from "./game-topbar.tsx";
import { Prompt } from "./prompt.tsx";
import { SetupForm } from "./setup-form.tsx";
import { BoxPanel, HiddenPanel, RoundLog } from "./side-panels.tsx";
import type { DebuggerActions, DebuggerHandlers, SessionSnapshot, UiState } from "./types.ts";
import { FormError, Panel, PromptActions, SectionTitle, SetupShell } from "./ui.tsx";

export const FatalErrorScreen = ({ fatalError, onNewGame }: { fatalError: string; onNewGame: () => void }) => {
  const t = useT();
  return (
    <SetupShell>
      <Panel className="p-6 shadow-card sm:p-7">
        <p className="mb-2 text-[11px] font-bold tracking-[0.16em] text-primary uppercase">
          {t("debugger.fatal.eyebrow")}
        </p>
        <h1 className="mb-2.5 font-serif text-[26px] leading-tight font-semibold sm:text-[32px]">
          {t("debugger.fatal.title")}
        </h1>
        <FormError message={fatalError} />
        <PromptActions>
          <Button onClick={onNewGame}>{t("common.newGame")}</Button>
        </PromptActions>
      </Panel>
    </SetupShell>
  );
};

export const SetupScreen = ({ ctx, actions }: { ctx: DebuggerContext; actions: DebuggerActions }) => (
  <SetupShell>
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
  </SetupShell>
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
  <main className="flex min-w-0 flex-col gap-4">
    <TableScene session={session} />
    <Prompt session={session} ui={ui} handlers={handlers} />
  </main>
);

const SideColumn = ({ session }: { session: SessionSnapshot }) => {
  const t = useT();
  const starter = session.first_player === 0 ? t("common.opponent") : t("common.bot");
  return (
    <aside className="flex flex-col gap-4 pr-0.5 min-[1121px]:sticky min-[1121px]:top-[18px] min-[1121px]:max-h-[calc(100vh-36px)] min-[1121px]:overflow-y-auto">
      <BoxPanel session={session} />
      <HiddenPanel session={session} />
      <Panel className="p-4">
        <SectionTitle
          title={t("game.log.roundTitle", { round: session.round })}
          hint={t("debugger.log.hintStarts", { starter })}
        />
        <div className="max-h-[340px] overflow-y-scroll overscroll-contain pr-0.5">
          <RoundLog session={session} />
        </div>
      </Panel>
    </aside>
  );
};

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
    <div className="relative mx-auto max-w-[1460px] px-5 pt-4 pb-10">
      <GameTopbar session={session} phase={phase} status={status} busy={ctx.busy} handlers={actions.handlers} />
      <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-5 max-[1120px]:grid-cols-1">
        <TableColumn session={session} ui={ui} handlers={actions.handlers} />
        <SideColumn session={session} />
      </div>
      {phase === "setup" ? <RoundSetupModal ctx={ctx} actions={actions} session={session} /> : null}
    </div>
  );
};
