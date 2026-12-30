export interface GeishaStyle {
  name: string;
  kanji: readonly [string, string];
  gift: "flute" | "fan" | "scroll" | "shamisen" | "umbrella" | "tea" | "hairpin";
  value: "2" | "3" | "4" | "5";
  moon: "left" | "right";
  characters: readonly string[];
  base: string;
  light: string;
  dark: string;
}

export const GEISHA_STYLES: readonly GeishaStyle[] = [
  {
    name: "Ayane",
    kanji: ["絢", "音"],
    gift: "flute",
    value: "2",
    moon: "right",
    characters: ["日", "式", "篠", "笛"],
    base: "#b79ad4",
    light: "#dccbe9",
    dark: "#6f5a8c",
  },
  {
    name: "Iroha",
    kanji: ["彩", "葉"],
    gift: "fan",
    value: "2",
    moon: "left",
    characters: ["舞", "扇"],
    base: "#dd4b38",
    light: "#f0a08a",
    dark: "#8a2a1e",
  },
  {
    name: "Tomoyo",
    kanji: ["知", "世"],
    gift: "scroll",
    value: "2",
    moon: "right",
    characters: ["古", "書", "卷", "軸"],
    base: "#f2d94e",
    light: "#fbf0b0",
    dark: "#b89a1e",
  },
  {
    name: "Chiharu",
    kanji: ["千", "春"],
    gift: "shamisen",
    value: "3",
    moon: "left",
    characters: ["三", "味", "線"],
    base: "#f5a55c",
    light: "#fbd2a2",
    dark: "#b86a22",
  },
  {
    name: "Yoko",
    kanji: ["洋", "子"],
    gift: "umbrella",
    value: "3",
    moon: "left",
    characters: ["油", "紙", "傘"],
    base: "#86b0e0",
    light: "#cfe1f4",
    dark: "#3d6aa6",
  },
  {
    name: "Anju",
    kanji: ["杏", "樹"],
    gift: "tea",
    value: "4",
    moon: "left",
    characters: ["茶", "具"],
    base: "#8cc24f",
    light: "#c9e3a0",
    dark: "#4a7d2a",
  },
  {
    name: "Ruri",
    kanji: ["瑠", "璃"],
    gift: "hairpin",
    value: "5",
    moon: "right",
    characters: ["櫻", "花", "髮", "簪"],
    base: "#f2a8c4",
    light: "#f9d6e3",
    dark: "#b4577a",
  },
];
