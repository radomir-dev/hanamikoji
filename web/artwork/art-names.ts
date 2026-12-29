import type { MessageKey } from "@/lib/i18n/messages-en.ts";

export const ART_NAMES = {
  flute: "Hibiki",
  fan: "Akane",
  scroll: "Fumi",
  shamisen: "Kanade",
  umbrella: "Mio",
  tea: "Midori",
  hairpin: "Momo",
} as const;
export const GIFT_LABELS: Record<keyof typeof ART_NAMES, MessageKey> = {
  flute: "artwork.gift.flute",
  fan: "artwork.gift.fan",
  scroll: "artwork.gift.scroll",
  shamisen: "artwork.gift.shamisen",
  umbrella: "artwork.gift.umbrella",
  tea: "artwork.gift.tea",
  hairpin: "artwork.gift.hairpin",
};
