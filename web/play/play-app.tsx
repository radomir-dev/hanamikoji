import { parseAsBoolean, parseAsInteger, parseAsString, useQueryState } from "nuqs";
import { useEffect, useRef } from "react";

import { useT } from "@/lib/i18n/use-t.ts";

import { resetGame, runCommand, startGame } from "./play-actions.ts";
import type { SetPlayState } from "./play-actions.ts";
import { nextRound, stepPlay, submitPlayAction, submitPlayChoice } from "./play-api.ts";
import { PlayGame } from "./play-game.tsx";
import { PlaySetup } from "./play-setup.tsx";
import { usePlayStore } from "./play-state.ts";
import type { PlayUiState } from "./play-state.ts";
import type { PlayBotOption, PlayMode } from "./types.ts";
import { useRoundPresentation } from "./use-round-presentation.ts";

const fallbackBot = (bots: PlayBotOption[]): string => {
  const names = bots.map((bot) => bot.name);
  return names.includes("round_rollout") ? "round_rollout" : (bots[0]?.name ?? "");
};

const activeBot = (bots: PlayBotOption[], param: string): string =>
  bots.some((bot) => bot.name === param) ? param : fallbackBot(bots);

const activeOpponent = (bots: PlayBotOption[], param: string, primary: string): string => {
  const names = bots.map((bot) => bot.name);
  if (names.includes(param)) {
    return param;
  }
  const others = names.filter((name) => name !== primary);
  return others.includes("round_rollout") ? "round_rollout" : (others[0] ?? primary);
};

const modeValue = (param: string): PlayMode => {
  if (import.meta.env.VITE_PUBLIC === "1") {
    return "human";
  }
  return param === "bots" ? "bots" : "human";
};

interface ScreenProps {
  state: PlayUiState;
  setState: SetPlayState;
}

const useBotsAutoStep = (state: PlayUiState, setState: SetPlayState) => {
  const stepping = useRef(false);
  const { session } = state;
  const shouldStep =
    session !== null && session.phase === "bot_turn" && !state.busy && !state.starting && state.actionError === "";
  useEffect(() => {
    if (!shouldStep || stepping.current) {
      return;
    }
    stepping.current = true;
    void runCommand(setState, stepPlay).finally(() => {
      stepping.current = false;
    });
  }, [shouldStep, setState]);
};

const useAutoNextRound = (state: PlayUiState, setState: SetPlayState, pauseMs: number) => {
  const { session } = state;
  const waiting = session !== null && session.phase === "round_end" && !state.busy && state.actionError === "";
  const round = session?.round;
  useEffect(() => {
    const timer = waiting
      ? setTimeout(() => {
          void runCommand(setState, nextRound);
        }, pauseMs)
      : undefined;
    return () => {
      clearTimeout(timer);
    };
  }, [waiting, round, setState, pauseMs]);
};

const gameHandlers = (setState: SetPlayState) => ({
  onAction: (action: unknown) => {
    void runCommand(setState, async () => await submitPlayAction(action));
  },
  onChoice: (choice: number) => {
    void runCommand(setState, async () => await submitPlayChoice(choice));
  },
  onNewGame: () => {
    resetGame(setState);
  },
});

const PlayScreen = ({ state, setState }: ScreenProps) => {
  useBotsAutoStep(state, setState);
  const presentation = useRoundPresentation(state.session);
  useAutoNextRound(state, setState, presentation.pauseMs);
  const [revealParam, setRevealParam] = useQueryState("reveal", parseAsBoolean.withDefault(false));
  if (state.session === null) {
    return null;
  }
  return (
    <PlayGame
      snapshot={presentation.snapshot ?? state.session}
      busy={state.busy || state.starting}
      actionError={state.actionError}
      revealed={state.session.mode === "bots" && revealParam}
      onToggleReveal={() => {
        void setRevealParam(!revealParam, { history: "replace" });
      }}
      {...gameHandlers(setState)}
    />
  );
};

const useSetupQuery = (bots: PlayBotOption[]) => {
  const [botParam, setBotParam] = useQueryState("bot", parseAsString.withDefault(""));
  const [opponentParam, setOpponentParam] = useQueryState("opponent", parseAsString.withDefault(""));
  const [modeParam, setModeParam] = useQueryState("mode", parseAsString.withDefault("human"));
  const [firstParam, setFirstParam] = useQueryState("first", parseAsInteger.withDefault(0));
  const botName = activeBot(bots, botParam);
  return {
    mode: modeValue(modeParam),
    botName,
    opponentName: activeOpponent(bots, opponentParam, botName),
    first: firstParam === 1 ? 1 : 0,
    setBotParam,
    setOpponentParam,
    setModeParam,
    setFirstParam,
  };
};

type Query = ReturnType<typeof useSetupQuery>;

const setParamHandler = (setter: Query["setBotParam"], setState: SetPlayState) => (value: string) => {
  void setter(value, { history: "replace" });
  setState((current) => ({ ...current, formError: "" }));
};

const startHandler = (query: Query, setState: SetPlayState) => () => {
  void query.setBotParam(query.botName, { history: "replace" });
  void query.setFirstParam(query.first, { history: "replace" });
  void query.setModeParam(query.mode, { history: "replace" });
  if (query.mode === "bots") {
    void query.setOpponentParam(query.opponentName, { history: "replace" });
  }
  void startGame(setState, query.botName, query.first, query.mode === "bots" ? query.opponentName : null);
};

const SetupScreen = ({ state, setState }: ScreenProps) => {
  const query = useSetupQuery(state.bots);
  return (
    <PlaySetup
      mode={query.mode}
      bots={state.bots}
      botName={query.botName}
      opponentName={query.opponentName}
      first={query.first}
      busy={state.starting}
      error={state.formError}
      onModeChange={(value) => {
        void query.setModeParam(value, { history: "replace" });
        setState((current) => ({ ...current, formError: "" }));
      }}
      onBotChange={setParamHandler(query.setBotParam, setState)}
      onOpponentChange={setParamHandler(query.setOpponentParam, setState)}
      onFirstChange={(value) => {
        void query.setFirstParam(value, { history: "replace" });
        setState((current) => ({ ...current, formError: "" }));
      }}
      onStart={startHandler(query, setState)}
    />
  );
};

export const PlayApp = () => {
  const t = useT();
  const { state, setState } = usePlayStore();
  if (state.loading) {
    return <div className="px-6 py-16 text-center text-text-2">{t("common.loading")}</div>;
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
