import { parseAsInteger, parseAsString, useQueryState } from "nuqs";

import { resetGame, runCommand, startGame } from "./play-actions.ts";
import type { SetPlayState } from "./play-actions.ts";
import { nextRound, submitPlayAction, submitPlayChoice } from "./play-api.ts";
import { PlayGame } from "./play-game.tsx";
import { PlaySetup } from "./play-setup.tsx";
import { usePlayStore } from "./play-state.ts";
import type { PlayUiState } from "./play-state.ts";
import type { PlayBotOption } from "./types.ts";

const fallbackBot = (bots: PlayBotOption[]): string => {
  const names = bots.map((bot) => bot.name);
  return names.includes("buaa_montecarlo") ? "buaa_montecarlo" : (bots[0]?.name ?? "");
};

const activeBot = (bots: PlayBotOption[], param: string): string =>
  bots.some((bot) => bot.name === param) ? param : fallbackBot(bots);

interface ScreenProps {
  state: PlayUiState;
  setState: SetPlayState;
}

const PlayScreen = ({ state, setState }: ScreenProps) => {
  const { session } = state;
  if (session === null) {
    return null;
  }
  return (
    <PlayGame
      snapshot={session}
      busy={state.busy || state.starting}
      actionError={state.actionError}
      onAction={(action) => {
        void runCommand(setState, async () => await submitPlayAction(action));
      }}
      onChoice={(choice) => {
        void runCommand(setState, async () => await submitPlayChoice(choice));
      }}
      onNextRound={() => {
        void runCommand(setState, nextRound);
      }}
      onNewGame={() => {
        void resetGame(setState);
      }}
    />
  );
};

const SetupScreen = ({ state, setState }: ScreenProps) => {
  const [botParam, setBotParam] = useQueryState("bot", parseAsString.withDefault(""));
  const [firstParam, setFirstParam] = useQueryState("first", parseAsInteger.withDefault(0));
  const botName = activeBot(state.bots, botParam);
  const first = firstParam === 1 ? 1 : 0;
  const clearFormError = () => {
    setState((current) => ({ ...current, formError: "" }));
  };
  return (
    <PlaySetup
      bots={state.bots}
      botName={botName}
      first={first}
      busy={state.starting}
      error={state.formError}
      onBotChange={(value) => {
        void setBotParam(value, { history: "replace" });
        clearFormError();
      }}
      onFirstChange={(value) => {
        void setFirstParam(value, { history: "replace" });
        clearFormError();
      }}
      onStart={() => {
        void setBotParam(botName, { history: "replace" });
        void startGame(setState, botName, first);
      }}
    />
  );
};

export const PlayApp = () => {
  const { state, setState } = usePlayStore();
  if (state.loading) {
    return <div className="px-6 py-16 text-center text-text-2">Ładowanie…</div>;
  }
  if (state.session !== null) {
    return <PlayScreen state={state} setState={setState} />;
  }
  return (
    <>
      {state.loadError === "" ? null : <p className="px-5 pt-4 text-ink-red">{state.loadError}</p>}
      <SetupScreen state={state} setState={setState} />
    </>
  );
};
