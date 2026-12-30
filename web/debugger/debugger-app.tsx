import { useT } from "@/lib/i18n/use-t.ts";
import type { Translate } from "@/lib/i18n/use-t.ts";

import { createActions } from "./debugger-actions.ts";
import type { DebuggerContext, DebuggerState } from "./debugger-context.ts";
import { buildUi, phaseStatus } from "./debugger-helpers.ts";
import { GameScreen, FatalErrorScreen } from "./debugger-views.tsx";
import type { DebuggerActions } from "./types.ts";
import {
  useInitialLoadEffect,
  useAutoCalculateEffect,
  useEnsureSessionEffect,
  useParamSyncEffect,
  useTokenRestoreEffect,
} from "./use-debugger-effects.ts";
import { useDebuggerQuery } from "./use-debugger-query.ts";
import { useDebuggerState } from "./use-debugger-state.ts";

const renderScreen = (state: DebuggerState, ctx: DebuggerContext, actions: DebuggerActions, t: Translate) => {
  if (!state.botsLoaded) {
    return <div className="px-6 py-16 text-center text-text-2">{t("common.loading")}</div>;
  }
  if (state.fatalError) {
    return <FatalErrorScreen fatalError={state.fatalError} onNewGame={actions.handleNewGame} />;
  }
  if (!state.session) {
    return <div className="px-6 py-16 text-center text-text-2">{t("common.loading")}</div>;
  }
  const ui = buildUi(ctx);
  const status = phaseStatus(state.session, state.busy, t);
  return <GameScreen ctx={ctx} status={status} ui={ui} actions={actions} />;
};

export const DebuggerApp = () => {
  const t = useT();
  const query = useDebuggerQuery();
  const state = useDebuggerState(query);
  const ctx: DebuggerContext = { ...query, ...state };
  const actions = createActions(ctx);
  useInitialLoadEffect(ctx);
  useTokenRestoreEffect(ctx);
  useParamSyncEffect(ctx);
  useAutoCalculateEffect(ctx);
  useEnsureSessionEffect(ctx);
  return renderScreen(state, ctx, actions, t);
};
