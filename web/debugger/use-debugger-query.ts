import { parseAsInteger, parseAsString, useQueryState } from "nuqs";

import type { DebuggerQuery } from "./debugger-context.ts";

export const useDebuggerQuery = (): DebuggerQuery => {
  const [token, setToken] = useQueryState("h");
  const [botParam, setBotParam] = useQueryState("bot", parseAsString.withDefault(""));
  const [firstParam, setFirstParam] = useQueryState("first", parseAsInteger.withDefault(0));
  const [setupHandParam, setSetupHandParam] = useQueryState("setupHand", parseAsString.withDefault(""));
  const [actionParam, setActionParam] = useQueryState("action", parseAsString);
  const [cardsParam, setCardsParam] = useQueryState("cards", parseAsString.withDefault(""));
  const [offerParam, setOfferParam] = useQueryState("offer", parseAsInteger);
  const [drawParam, setDrawParam] = useQueryState("draw", parseAsInteger);
  return {
    token,
    setToken,
    botParam,
    setBotParam,
    firstParam,
    setFirstParam,
    setupHandParam,
    setSetupHandParam,
    actionParam,
    setActionParam,
    cardsParam,
    setCardsParam,
    offerParam,
    setOfferParam,
    drawParam,
    setDrawParam,
  };
};
