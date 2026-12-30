import { useState } from "react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/use-t.ts";

import type { DebuggerContext } from "./debugger-context.ts";
import { canPickBotSetup } from "./debugger-helpers.ts";
import { TableScene } from "./game-table.tsx";
import { GameTopbar } from "./game-topbar.tsx";
import { MobilePanels } from "./mobile-panels.tsx";
import { Prompt } from "./prompt.tsx";
import { SetupControls } from "./setup-controls.tsx";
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

const TableColumn = ({
  session,
  ui,
  handlers,
  showPanels,
  onClosePanels,
}: {
  session: SessionSnapshot;
  ui: UiState;
  handlers: DebuggerHandlers;
  showPanels: boolean;
  onClosePanels: () => void;
}) => (
  <main className="flex min-w-0 flex-1 flex-col gap-4 max-md:min-h-0 max-md:gap-1.5">
    <TableScene session={session} />
    <Prompt session={session} ui={ui} handlers={handlers} hiddenMobile={showPanels} />
    {showPanels ? <MobilePanels session={session} onClose={onClosePanels} /> : null}
  </main>
);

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

const SetupBar = ({
  ctx,
  session,
  handlers,
}: {
  ctx: DebuggerContext;
  session: SessionSnapshot;
  handlers: DebuggerHandlers;
}) => {
  const pickable = canPickBotSetup(session);
  return (
    <div
      className={`mb-4 flex flex-wrap items-center gap-2.5 max-md:mb-1 max-md:grid max-md:grid-cols-2 max-md:gap-1 ${pickable ? "" : "max-md:hidden"}`}
    >
      <SetupControls
        bots={ctx.bots}
        botName={session.bot.name}
        first={session.match_first_player}
        enabled={pickable && !ctx.busy}
        onBotChange={handlers.handleBotChange}
        onFirstChange={handlers.handleFirstChange}
      />
    </div>
  );
};

interface GameBodyProps {
  ctx: DebuggerContext;
  ui: UiState;
  actions: DebuggerActions;
  showPanels: boolean;
  onClosePanels: () => void;
}

const GameBody = ({ ctx, ui, actions, showPanels, onClosePanels }: GameBodyProps) => {
  const { session } = ctx;
  if (!session) {
    return null;
  }
  return (
    <>
      <SetupBar ctx={ctx} session={session} handlers={actions.handlers} />
      <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-5 max-[1120px]:grid-cols-1 max-md:flex max-md:min-h-0 max-md:flex-1 max-md:flex-col max-md:items-stretch max-md:gap-1.5">
        <TableColumn
          session={session}
          ui={ui}
          handlers={actions.handlers}
          showPanels={showPanels}
          onClosePanels={onClosePanels}
        />
        <SideColumn session={session} />
      </div>
    </>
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
  const { session, busy } = ctx;
  if (!session) {
    return null;
  }
  return (
    <GameFrame>
      <GameTopbar
        session={session}
        status={status}
        busy={busy}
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
