import { BOT_META } from "@/bots/registry.ts";
import { translateCurrent } from "@/lib/i18n/use-t.ts";
import { MEME_BOTS } from "@/personas.ts";

import { startPlaySession } from "./local-session.ts";
import type { LocalPlaySession } from "./local-session.ts";
import type { ActionName, PlayBotOption, PlaySnapshot } from "./types.ts";

let current: LocalPlaySession | null = null;

export const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));

const requireSession = (): LocalPlaySession => {
  if (current === null) {
    throw new Error(translateCurrent("play.api.noSession"));
  }
  return current;
};

const botOptions = (): PlayBotOption[] =>
  BOT_META.filter((meta) => import.meta.env.VITE_PUBLIC !== "1" || !MEME_BOTS.includes(meta.name)).map((meta) => ({
    name: meta.name,
    language: meta.language,
    source: meta.source,
    wins: meta.wins,
    games: meta.games,
  }));

export const fetchBots = (): PlayBotOption[] => botOptions();

export const fetchPlaySession = (): PlaySnapshot | null => current?.snapshot() ?? null;

export const startPlay = async (bot: string, first: number, opponent: string | null): Promise<PlaySnapshot> => {
  current?.close();
  current = null;
  current = await startPlaySession(bot, opponent, first);
  return current.snapshot();
};

export const stepPlay = async (): Promise<PlaySnapshot> => await requireSession().step();

export const submitPlayAction = async (action: unknown): Promise<PlaySnapshot> =>
  await requireSession().submitAction(action);

export const submitPlayChoice = async (choice: number): Promise<PlaySnapshot> =>
  await requireSession().submitChoice(choice);

export const nextRound = async (): Promise<PlaySnapshot> => await requireSession().nextRound();

export const endPlay = (): void => {
  current?.close();
  current = null;
};

export const actionPayload = (name: ActionName, cards: number[]) => {
  if (name === "secret") {
    return { action: "secret", card: cards[0] ?? null };
  }
  if (name === "competition") {
    return { action: "competition", groups: [cards.slice(0, 2), cards.slice(2, 4)] };
  }
  return { action: name, cards };
};
