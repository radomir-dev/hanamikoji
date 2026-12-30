import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/use-t.ts";

import type { DebuggerContext } from "./debugger-context.ts";
import { canPickBotSetup } from "./debugger-helpers.ts";
import { TableScene } from "./game-table.tsx";
import { GameTopbar } from "./game-topbar.tsx";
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

const SetupBar = ({
  ctx,
  session,
  handlers,
}: {
  ctx: DebuggerContext;
  session: SessionSnapshot;
  handlers: DebuggerHandlers;
}) => (
  <div className="mb-4 flex flex-wrap items-center gap-2.5">
    <SetupControls
      bots={ctx.bots}
      botName={session.bot.name}
      first={session.match_first_player}
      enabled={canPickBotSetup(session) && !ctx.busy}
      onBotChange={handlers.handleBotChange}
      onFirstChange={handlers.handleFirstChange}
    />
  </div>
);

interface GameScreenProps {
  ctx: DebuggerContext;
  status: string;
  ui: UiState;
  actions: DebuggerActions;
}

export const GameScreen = ({ ctx, status, ui, actions }: GameScreenProps) => {
  const { session, busy } = ctx;
  if (!session) {
    return null;
  }
  const { handlers } = actions;
  return (
    <div className="relative mx-auto max-w-[1460px] px-5 pt-4 pb-10">
      <GameTopbar session={session} phase={session.phase} status={status} busy={busy} handlers={handlers} />
      <SetupBar ctx={ctx} session={session} handlers={handlers} />
      <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-5 max-[1120px]:grid-cols-1">
        <TableColumn session={session} ui={ui} handlers={handlers} />
        <SideColumn session={session} />
      </div>
    </div>
  );
};
