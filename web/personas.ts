import type { MessageKey } from "@/lib/i18n/messages-en.ts";

export interface Persona {
  id: string;
  titleKey: MessageKey;
  bioKey: MessageKey;
  level: number;
  avatar: string;
}

const TITLE_KEYS: Record<string, MessageKey> = {
  "01": "persona.title.01",
  "02": "persona.title.02",
  "03": "persona.title.03",
  "04": "persona.title.04",
  "05": "persona.title.05",
  "06": "persona.title.06",
  "07": "persona.title.07",
  "08": "persona.title.08",
  "09": "persona.title.09",
  "10": "persona.title.10",
  "11": "persona.title.11",
  "12": "persona.title.12",
  "13": "persona.title.13",
  "14": "persona.title.14",
  "15": "persona.title.15",
  "16": "persona.title.16",
  "17": "persona.title.17",
  "18": "persona.title.18",
  "19": "persona.title.19",
  "20": "persona.title.20",
  "21": "persona.title.21",
  "22": "persona.title.22",
  "23": "persona.title.23",
  "24": "persona.title.24",
  "25": "persona.title.25",
  "26": "persona.title.26",
  "27": "persona.title.27",
  "28": "persona.title.28",
  "29": "persona.title.29",
  "30": "persona.title.30",
};

const BIO_KEYS: Record<string, MessageKey> = {
  "01": "persona.bio.01",
  "02": "persona.bio.02",
  "03": "persona.bio.03",
  "04": "persona.bio.04",
  "05": "persona.bio.05",
  "06": "persona.bio.06",
  "07": "persona.bio.07",
  "08": "persona.bio.08",
  "09": "persona.bio.09",
  "10": "persona.bio.10",
  "11": "persona.bio.11",
  "12": "persona.bio.12",
  "13": "persona.bio.13",
  "14": "persona.bio.14",
  "15": "persona.bio.15",
  "16": "persona.bio.16",
  "17": "persona.bio.17",
  "18": "persona.bio.18",
  "19": "persona.bio.19",
  "20": "persona.bio.20",
  "21": "persona.bio.21",
  "22": "persona.bio.22",
  "23": "persona.bio.23",
  "24": "persona.bio.24",
  "25": "persona.bio.25",
  "26": "persona.bio.26",
  "27": "persona.bio.27",
  "28": "persona.bio.28",
  "29": "persona.bio.29",
  "30": "persona.bio.30",
};

const LEVELS: Record<string, number> = {};
for (let n = 1; n <= 30; n += 1) {
  const id = String(n).padStart(2, "0");
  LEVELS[id] = n <= 6 ? 5 : Math.max(1, 5 - Math.ceil((n - 6) / 6));
}

const BOTS_BY_ELO = [
  "buaa_montecarlo",
  "buaa_classmate",
  "triw_normal",
  "claude_ai",
  "cl0udtide_buaa",
  "greedy",
  "will_dqn2",
  "will_clever",
  "lazyfish_buaa",
  "east_fuzzy",
  "will_max",
  "felix_smarter_keri",
  "prologin_champion",
  "auto_bot",
  "will_dqn_vs_rand",
  "felix_keri",
  "will_dqn_baseline",
  "will_dqn6",
  "will_random",
  "felix_robert",
  "random",
  "pyhanamikoji",
  "will_min",
  "felix_pink5",
  "value_pimc",
];

export const AVATAR_IDS = Array.from({ length: 30 }, (_, index) => String(index + 1).padStart(2, "0"));

export const avatarPersona = (id: string): Persona | undefined => {
  if (!AVATAR_IDS.includes(id)) {
    return undefined;
  }
  const titleKey = TITLE_KEYS[id];
  const bioKey = BIO_KEYS[id];
  if (titleKey === undefined || bioKey === undefined) {
    return undefined;
  }
  return {
    id,
    titleKey,
    bioKey,
    level: LEVELS[id] ?? 1,
    avatar: `${import.meta.env.BASE_URL}avatars/${id}.webp`,
  };
};

export const personaFor = (botName: string): Persona | undefined => {
  const index = BOTS_BY_ELO.indexOf(botName);
  return index === -1 ? undefined : avatarPersona(String(index + 1).padStart(2, "0"));
};
