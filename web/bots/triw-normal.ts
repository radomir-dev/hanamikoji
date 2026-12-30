import type { Offer, PlayerView } from "../engine/types.ts";
import { chooseNormalAction } from "./triw-normal-choose.ts";
import { chooseCompetitionResponse, chooseGiftResponse } from "./triw-normal-response.ts";
import type { Bot } from "./types.ts";

const chooseResponse = (view: PlayerView, offer: Offer): number =>
  offer.kind === "gift" ? chooseGiftResponse(view, offer) : chooseCompetitionResponse(view, offer);

export const bot: Bot = {
  name: "possession_rules",
  version: "1",
  chooseAction: (state) => chooseNormalAction(state),
  respondOffer: (state, offer) => chooseResponse(state, offer),
};
