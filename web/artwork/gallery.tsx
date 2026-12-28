import { CssArtCard, CssArtPage } from "@/components/artwork/css-art-card.tsx";
import { GEISHA_STYLES } from "@/components/artwork/geisha-palette.ts";

import { ART_NAMES, GIFT_LABELS } from "./art-names.ts";
import { Avatars, SmallCards } from "./gallery-small.tsx";

interface GalleryCard {
  key: string;
  name: string;
  label: string;
}

const GROUPS: readonly (readonly [string, readonly GalleryCard[]])[] = [
  [
    "Gejsze",
    GEISHA_STYLES.map((style) => ({
      key: style.name,
      name: ART_NAMES[style.gift].toLowerCase(),
      label: style.name,
    })),
  ],
  [
    "Prezenty",
    GEISHA_STYLES.map((style) => ({
      key: style.gift,
      name: `podarunek_${ART_NAMES[style.gift].toLowerCase()}`,
      label: GIFT_LABELS[style.gift],
    })),
  ],
  ["Rewers", [{ key: "rewers", name: "rewers", label: "Rewers" }]],
];

export const Gallery = ({ animated }: { animated: boolean }) => (
  <div className="flex flex-col gap-10">
    <section className="flex flex-col gap-3">
      <h2 className="font-serif text-lg">Kafelki akcji (kliknięcie obraca kafelek)</h2>
      <CssArtPage name="kafelki_akcji" label="Kafelki akcji" animated={animated} />
    </section>
    <section className="flex flex-col gap-3">
      <h2 className="font-serif text-lg">Żeton przychylności (kliknij pole na karcie)</h2>
      <CssArtPage name="zeton_przychylnosci" label="Żeton przychylności" animated={animated} />
    </section>
    {GROUPS.map(([title, cards]) => (
      <section key={title} className="flex flex-col gap-3">
        <h2 className="font-serif text-lg">{title}</h2>
        <div className="grid items-start gap-5" style={{ gridTemplateColumns: "repeat(auto-fill, 12rem)" }}>
          {cards.map((card) => (
            <figure key={card.key} className="m-0 flex flex-col gap-1.5">
              <CssArtCard name={card.name} label={card.label} animated={animated} />
              <figcaption className="text-xs text-muted-foreground">{card.label}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    ))}
    <SmallCards />
    <Avatars />
  </div>
);
