import { parseAsString, useQueryState } from "nuqs";
import { useEffect } from "react";

import { AVATAR_IDS, avatarPersona, personaFor } from "@/personas.ts";
import type { Persona } from "@/personas.ts";

export const NO_AVATAR = "none";

const randomAvatar = (taken: string | undefined): string => {
  const free = AVATAR_IDS.filter((id) => id !== taken);
  return free[Math.floor(Math.random() * free.length)] ?? "01";
};

export const seatAvatar = (param: string): Persona | undefined => avatarPersona(param);

export const useAvatarParam = () => useQueryState("avatar", parseAsString.withDefault(""));

export const useOpponentAvatar = (botName: string) => {
  const [param, setParam] = useAvatarParam();
  const taken = personaFor(botName)?.id;
  const valid = param === NO_AVATAR || (avatarPersona(param) !== undefined && param !== taken);
  useEffect(() => {
    if (!valid) {
      void setParam(randomAvatar(taken), { history: "replace" });
    }
  }, [valid, taken, setParam]);
  return [param, setParam] as const;
};
