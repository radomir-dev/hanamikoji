import type { ReactNode } from "react";

import { ActionTileBackground } from "@/components/artwork/action-tile-background.tsx";
import type { ActionTileTint } from "@/components/artwork/action-tile-background.tsx";
import type { ActionId } from "@/components/artwork/action-tile-layout.ts";
import { ActionTile } from "@/components/artwork/action-tile.tsx";
import { FavorTokenClean } from "@/components/artwork/favor-token-clean.tsx";
import { FavorToken } from "@/components/artwork/favor-token.tsx";
import { GiftBack } from "@/components/artwork/gift-back.tsx";

import { badgeItems } from "./badge-items.tsx";
import { DIGIT_COLUMNS, digitItems } from "./digit-items.tsx";
import { arrowItems, tileCardItems } from "./tile-card-items.tsx";

export interface ArtItem {
  label: string;
  aspect: string;
  round?: boolean;
  reference?: string;
  render?: () => ReactNode;
}

export interface ArtSection {
  id: string;
  title: string;
  reference: string;
  referenceCaption: string;
  columns?: number;
  items: readonly ArtItem[];
}

const TileSvg = ({ tint }: { tint: ActionTileTint }) => (
  <svg viewBox="0 0 100 100" className="block w-full" role="img" aria-label="Tło kafelka akcji">
    <ActionTileBackground tint={tint} />
  </svg>
);

const ref = (path: string): string => `/reference/${path}`;

const GEISHAS = ["Yoko", "Ruri", "Iroha", "Ayane", "Tomoyo", "Anju", "Chiharu"];
const GIFTS = [
  ["Flet", "flute"],
  ["Wachlarz", "fan"],
  ["Zwój", "scroll"],
  ["Shamisen", "shamisen"],
  ["Parasol", "umbrella"],
  ["Herbata", "tea"],
  ["Spinka do włosów", "hairpin"],
] as const;
const ACTIONS = ["Sekret", "Eliminacja", "Kompromis", "Podwójny Podarunek"];

const ACTION_IDS: readonly ActionId[] = ["secret", "elimination", "compromise", "double"];
const TILE_VARIANTS = [
  ["yellow", "żółty", "yellow"],
  ["purple", "fioletowy", "purple"],
  ["grey", "szary", "back"],
] as const;

const actionTiles = (): ArtItem[] =>
  TILE_VARIANTS.flatMap(([tint, colour, file]) =>
    ACTIONS.map((name, index) => ({
      label: `${name} (${colour})`,
      aspect: "1",
      reference: ref(`derived/action-${file}-${index + 1}.png`),
      render: () => <ActionTile action={ACTION_IDS[index] ?? "secret"} tint={tint} />,
    }))
  );

export const SECTIONS: readonly ArtSection[] = [
  {
    id: "geisha",
    title: "Plansze gejsz (7, ta sama grafika z obu stron)",
    reference: ref("maisherly/cover-card.jpg"),
    referenceCaption: "ArtStation: okładka z kartą",
    items: GEISHAS.map((name) => ({
      label: name,
      aspect: "2/3",
      reference: ref(`maisherly/${name.toLowerCase()}.jpg`),
    })),
  },
  {
    id: "gifts",
    title: "Karty prezentów, awersy (7 typów)",
    reference: ref("whatsericplaying/all-item-cards.jpg"),
    referenceCaption: "What's Eric Playing: komplet kart prezentów",
    items: GIFTS.map(([label, file]) => ({ label, aspect: "2/3", reference: ref(`derived/gift-${file}.png`) })),
  },
  {
    id: "back",
    title: "Rewers karty prezentu",
    reference: ref("user/rewers-trzy-karty.jpg"),
    referenceCaption: "Zdjęcie z własnej talii",
    items: [
      {
        label: "Rewers",
        aspect: "2/3",
        reference: ref("derived/gift-back.png"),
        render: () => <GiftBack titled />,
      },
      {
        label: "Rewers bez napisu",
        aspect: "2/3",
        reference: ref("derived/gift-back-clean.png"),
        render: () => <GiftBack />,
      },
    ],
  },
  {
    id: "favor",
    title: "Żeton przychylności",
    reference: ref("whatsericplaying/favor-tokens.jpg"),
    referenceCaption: "What's Eric Playing: 7 żetonów",
    items: [
      {
        label: "Żeton",
        aspect: "1",
        round: true,
        reference: ref("derived/favor-token-2.png"),
        render: () => <FavorToken />,
      },
      {
        label: "Żeton (czysty SVG)",
        aspect: "1",
        round: true,
        reference: ref("derived/favor-token-straight.png"),
        render: () => <FavorTokenClean />,
      },
    ],
  },
  {
    id: "action-bg",
    title: "Tło kafelków akcji (wspólne, tylko odcień)",
    reference: ref("derived/action-bg-yellow.png"),
    referenceCaption: "Tło wyczyszczone z ikon (kafelek 1)",
    items: [
      {
        label: "Tło żółte",
        aspect: "1",
        reference: ref("derived/action-bg-yellow.png"),
        render: () => <TileSvg tint="yellow" />,
      },
      {
        label: "Tło fioletowe",
        aspect: "1",
        reference: ref("derived/action-bg-purple.png"),
        render: () => <TileSvg tint="purple" />,
      },
      {
        label: "Tło szare",
        aspect: "1",
        reference: ref("derived/action-bg-grey.png"),
        render: () => <TileSvg tint="grey" />,
      },
    ],
  },
  {
    id: "tile-cards",
    title: "Karta na kafelku akcji (awers i rewers, kolor i czarno-biała)",
    reference: ref("derived/cards/back-color.png"),
    referenceCaption: "Rewers odtworzony z kafelków 1 i 2 (bez ikon)",
    columns: 6,
    items: [...tileCardItems(ref), ...arrowItems(ref)],
  },
  {
    id: "badges",
    title: "Cyfra z tłem akcji (wspólny komponent, tylko odcień)",
    reference: ref("derived/badges/badge-yellow-1.png"),
    referenceCaption: "Kafelek z wyciętą cyfrą (wzorzec)",
    columns: 12,
    items: badgeItems(ref),
  },
  {
    id: "digits",
    title: "Cyfry (wzorce do porównania czcionek)",
    reference: ref("derived/digits/sheet.png"),
    referenceCaption: "Cyfry z kafelków akcji (1–4) i kart prezentów (2–5)",
    columns: DIGIT_COLUMNS,
    items: digitItems(ref),
  },
  {
    id: "actions",
    title: "Kafelki akcji (żółte, fioletowe i szare)",
    reference: ref("whatsericplaying/action-tokens.jpg"),
    referenceCaption: "What's Eric Playing: kafelki akcji",
    columns: 12,
    items: actionTiles(),
  },
];
