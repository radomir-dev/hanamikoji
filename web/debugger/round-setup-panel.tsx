import type { DebuggerContext } from "./debugger-context.ts";
import { SetupForm } from "./setup-form.tsx";
import type { DebuggerActions, SessionSnapshot } from "./types.ts";

export const RoundSetupPanel = ({
  ctx,
  actions,
  session,
}: {
  ctx: DebuggerContext;
  actions: DebuggerActions;
  session: SessionSnapshot;
}) => (
  <div className="min-h-0 max-md:flex max-md:flex-1 max-md:flex-col">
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
  </div>
);
