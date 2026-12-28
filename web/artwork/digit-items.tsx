import { TRACED } from "@/components/artwork/digit-fonts/traced.ts";
import { DigitGlyph } from "@/components/artwork/digit-glyph.tsx";

import type { ArtItem } from "./catalog.tsx";

const SAMPLES = [
  { name: "Kafelek 1", digit: "1", file: "tile-yellow-1", aspect: "69/160" },
  { name: "Kafelek 2", digit: "2", file: "tile-yellow-2", aspect: "129/160" },
  { name: "Kafelek 3", digit: "3", file: "tile-yellow-3", aspect: "124/160" },
  { name: "Kafelek 4", digit: "4", file: "tile-yellow-4", aspect: "143/160" },
  { name: "Karta 5", digit: "5", file: "card-hairpin-5", aspect: "88/118" },
] as const;

export const DIGIT_COLUMNS = SAMPLES.length;

export const digitItems = (ref: (path: string) => string): ArtItem[] =>
  SAMPLES.map(({ name, digit, file, aspect }) => ({
    label: name,
    aspect,
    reference: ref(`derived/digits/${file}.png`),
    render: () => {
      const glyph = TRACED[digit];
      return glyph === undefined ? null : <DigitGlyph glyph={glyph} aspect={aspect} />;
    },
  }));
