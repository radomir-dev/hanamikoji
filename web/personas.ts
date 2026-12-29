export interface Persona {
  id: string;
  title: string;
  bio: string;
  level: number;
  avatar: string;
}

const TITLES_PL: Record<string, string> = {
  "01": "Dworzanin",
  "02": "Szogun",
  "03": "Książę",
  "04": "Mistrz miecza",
  "05": "Opat",
  "06": "Nadworny poeta",
  "07": "Strateg",
  "08": "Samuraj",
  "09": "Kapitan",
  "10": "Łucznik",
  "11": "Aktor kabuki",
  "12": "Ronin",
  "13": "Mistrz herbaty",
  "14": "Lekarz",
  "15": "Kupiec",
  "16": "Flecista",
  "17": "Malarz",
  "18": "Mnich",
  "19": "Wędrowiec",
  "20": "Rybak",
  "21": "Kowal",
  "22": "Ogrodnik",
  "23": "Drwal",
  "24": "Posłaniec",
  "25": "Uczeń",
  "26": "Nowicjusz",
  "27": "Tragarz",
  "28": "Latarnik",
  "29": "Marzyciel",
  "30": "Przybysz",
};

const BIOS_PL: Record<string, string> = {
  "01": "Gra spokojnie i nigdy nie zdradza, co ma na ręku.",
  "02": "Przywykł wygrywać, więc rzadko widzi powód, by się śpieszyć.",
  "03": "Wychowany w pałacu, liczy każdy ruch z dworską precyzją.",
  "04": "Tnie jednym ruchem i tak samo wybiera karty.",
  "05": "Cierpliwy do bólu, czeka, aż rywal sam się pomyli.",
  "06": "Układa kolejne akcje jak wersy: wszystko ma swój sens.",
  "07": "Planuje całą rundę, zanim zagra pierwszą kartę.",
  "08": "Honorowy i bezpośredni, nie blefuje bez potrzeby.",
  "09": "Dowodzi stołem pewnie, choć czasem za bardzo ryzykuje.",
  "10": "Celuje w jedną gejszę i trzyma się jej do końca.",
  "11": "Lubi efektowne zagrania, nawet gdy nie są najlepsze.",
  "12": "Samotnik bez planu, ale z dobrym instynktem.",
  "13": "Gra powoli i uważnie, jakby nalewał herbatę.",
  "14": "Dokładnie bada sytuację, zanim zdecyduje się na ruch.",
  "15": "Liczy zyski i straty, ale nie zawsze trafnie.",
  "16": "Gra z wyczuciem, choć czasem fałszuje.",
  "17": "Widzi na stole obraz, nie zawsze zgodny z zasadami.",
  "18": "Zaleca spokój, ale bywa nieprzewidywalny.",
  "19": "Idzie dalej, nie oglądając się na karty.",
  "20": "Rzuca przynętę i liczy na szczęście.",
  "21": "Gra mocno i prosto, bez subtelności.",
  "22": "Pielęgnuje jedną gejszę, resztą się nie przejmuje.",
  "23": "Rąbie karty tak, jak drewno: na ślepo.",
  "24": "Śpieszy się z każdą decyzją, bo ktoś na niego czeka.",
  "25": "Dopiero się uczy i gra tak, jak mu się wydaje.",
  "26": "Pierwszy raz widzi te karty i nie wstydzi się pytać.",
  "27": "Niesie cudze ciężary, a swoje karty trzyma z boku.",
  "28": "Świeci innym, a sam gra po omacku.",
  "29": "Gra tak, jak sobie wyobraża, że powinno być.",
  "30": "Wpadł przypadkiem, ale został na partię.",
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
  return {
    id,
    title: TITLES_PL[id] ?? id,
    bio: BIOS_PL[id] ?? "",
    level: LEVELS[id] ?? 1,
    avatar: `${import.meta.env.BASE_URL}avatars/${id}.webp`,
  };
};

export const personaFor = (botName: string): Persona | undefined => {
  const index = BOTS_BY_ELO.indexOf(botName);
  return index === -1 ? undefined : avatarPersona(String(index + 1).padStart(2, "0"));
};
