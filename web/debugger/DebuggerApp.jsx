import { createActions } from "./debuggerActions.js";
import { buildUi, phaseStatus } from "./debuggerHelpers.js";
import { GameScreen, SetupScreen, FatalErrorScreen } from "./DebuggerViews.jsx";
import { useInitialLoadEffect, useParamSyncEffect, useTokenRestoreEffect } from "./useDebuggerEffects.js";
import { useDebuggerQuery } from "./useDebuggerQuery.js";
import { useDebuggerState } from "./useDebuggerState.js";

function renderScreen(state, ctx, actions) {
  if (!state.botsLoaded) {
    return <div className="loading">Ładowanie…</div>;
  }
  if (state.fatalError) {
    return <FatalErrorScreen fatalError={state.fatalError} onNewGame={actions.newGame} />;
  }
  if (!state.session) {
    return <SetupScreen ctx={ctx} actions={actions} />;
  }
  const ui = buildUi(ctx);
  const status = phaseStatus(state.session, state.busy);
  return <GameScreen ctx={ctx} status={status} ui={ui} actions={actions} />;
}

export function DebuggerApp() {
  const query = useDebuggerQuery();
  const state = useDebuggerState(query);
  const ctx = { ...query, ...state };
  const actions = createActions(ctx);
  useInitialLoadEffect(ctx);
  useTokenRestoreEffect(ctx);
  useParamSyncEffect(ctx);
  return renderScreen(state, ctx, actions);
}
