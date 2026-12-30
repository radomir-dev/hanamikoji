import { createBot } from "./catalog.ts";
import type { Bot } from "./types.ts";

interface InitMessage {
  type: "init";
  name: string;
  budgetScale?: number;
}

interface ActionMessage {
  type: "choose_action";
  id: number;
  state: Parameters<Bot["chooseAction"]>[0];
}

interface OfferMessage {
  type: "respond_offer";
  id: number;
  state: Parameters<Bot["respondOffer"]>[0];
  offer: Parameters<Bot["respondOffer"]>[1];
}

type WorkerMessage = InitMessage | ActionMessage | OfferMessage;

let bot: Bot | null = null;

const reply = (message: object): void => {
  self.postMessage(message, { targetOrigin: self.location.origin });
};

const errorText = (error: unknown): string => (error instanceof Error ? error.message : String(error));

const handleInit = (message: InitMessage): void => {
  try {
    bot = createBot(message.name, { budgetScale: message.budgetScale });
    reply({ type: "ready", name: bot.name, version: bot.version });
  } catch (error) {
    reply({ type: "init_error", message: errorText(error) });
  }
};

const handleAction = async (message: ActionMessage): Promise<void> => {
  if (bot === null) {
    reply({ type: "error", id: message.id, message: "bot is not initialized" });
    return;
  }
  try {
    const action = await bot.chooseAction(message.state);
    reply({ type: "action", id: message.id, action });
  } catch (error) {
    reply({ type: "error", id: message.id, message: errorText(error) });
  }
};

const handleOffer = async (message: OfferMessage): Promise<void> => {
  if (bot === null) {
    reply({ type: "error", id: message.id, message: "bot is not initialized" });
    return;
  }
  try {
    const choice = await bot.respondOffer(message.state, message.offer);
    reply({ type: "choice", id: message.id, choice });
  } catch (error) {
    reply({ type: "error", id: message.id, message: errorText(error) });
  }
};

self.addEventListener("message", (event: MessageEvent<WorkerMessage>) => {
  const message = event.data;
  if (message.type === "init") {
    handleInit(message);
    return;
  }
  if (message.type === "choose_action") {
    void handleAction(message);
    return;
  }
  void handleOffer(message);
});
