import { useState } from "react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/use-t.ts";

import type { DebuggerContext } from "./debugger-context.ts";
import { TableScene } from "./game-table.tsx";
import { GameTopbar } from "./game-topbar.tsx";
import { MobilePanels } from "./mobile-panels.tsx";
import { Prompt } from "./prompt.tsx";
import { RoundSetupPanel } from "./round-setup-panel.tsx";
import { SetupForm } from "./setup-form.tsx";
import { BoxPanel, HiddenPanel, RoundLog } from "./side-panels.tsx";
import type { DebuggerActions, SessionSnapshot, UiState } from "./types.ts";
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

const TableColumn = ({
  ctx,
  ui,
  actions,
  showPanels,
  onClosePanels,
}: {
  ctx: DebuggerContext;
  ui: UiState;
  actions: DebuggerActions;
  showPanels: boolean;
  onClosePanels: () => void;
}) => {
  const { session } = ctx;
  if (!session) {
    return null;
  }
  const isSetup = session.phase === "setup";
  return (
    <main className="flex min-w-0 flex-1 flex-col gap-4 max-md:min-h-0 max-md:gap-1.5">
      <TableScene session={session} />
      {isSetup ? (
        <RoundSetupPanel ctx={ctx} actions={actions} session={session} />
      ) : (
        <Prompt session={session} ui={ui} handlers={actions.handlers} hiddenMobile={showPanels} />
      )}
      {showPanels ? <MobilePanels session={session} onClose={onClosePanels} /> : null}
    </main>
  );
};

const SideColumn = ({ session }: { session: SessionSnapshot }) => {
  const t = useT();
  const starter = session.first_player === 0 ? t("common.opponent") : t("common.bot");
  return (
    <aside className="flex flex-col gap-4 pr-0.5 max-md:hidden min-[1121px]:sticky min-[1121px]:top-[18px] min-[1121px]:max-h-[calc(100vh-36px)] min-[1121px]:overflow-y-auto">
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

const GameBody = ({
  ctx,
  ui,
  actions,
  showPanels,
  onClosePanels,
}: {
  ctx: DebuggerContext;
  ui: UiState;
  actions: DebuggerActions;
  showPanels: boolean;
  onClosePanels: () => void;
}) => {
  const { session } = ctx;
  if (!session) {
    return null;
  }
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-5 max-[1120px]:grid-cols-1 max-md:flex max-md:min-h-0 max-md:flex-1 max-md:flex-col max-md:items-stretch max-md:gap-1.5">
      <TableColumn ctx={ctx} ui={ui} actions={actions} showPanels={showPanels} onClosePanels={onClosePanels} />
      <SideColumn session={session} />
    </div>
  );
};

const GameFrame = ({ children }: { children: ReactNode }) => (
  <div className="relative mx-auto w-full max-w-[1460px] px-5 pt-4 pb-10 max-md:flex max-md:h-full max-md:min-h-0 max-md:max-w-none max-md:flex-col max-md:px-2 max-md:pt-2 max-md:pb-2">
    {children}
  </div>
);

interface GameScreenProps {
  ctx: DebuggerContext;
  status: string;
  ui: UiState;
  actions: DebuggerActions;
}

export const GameScreen = ({ ctx, status, ui, actions }: GameScreenProps) => {
  const [panelsOpen, setPanelsOpen] = useState(false);
  const { session } = ctx;
  if (!session) {
    return null;
  }
  return (
    <GameFrame>
      <GameTopbar
        session={session}
        status={status}
        busy={ctx.busy}
        handlers={actions.handlers}
        onOpenPanels={() => {
          setPanelsOpen((open) => !open);
        }}
      />
      <GameBody
        ctx={ctx}
        ui={ui}
        actions={actions}
        showPanels={panelsOpen}
        onClosePanels={() => {
          setPanelsOpen(false);
        }}
      />
    </GameFrame>
  );
};
