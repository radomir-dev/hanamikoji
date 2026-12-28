import type { ReactNode } from "react";

import { FavorTokenClean } from "@/components/artwork/favor-token-clean.tsx";
import { FavorToken } from "@/components/artwork/favor-token.tsx";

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
  items: readonly ArtItem[];
}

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

const actionTiles = (colour: string, file: string): ArtItem[] =>
  ACTIONS.flatMap((name, index) => [
    { label: `${name} (${colour}, kolor)`, aspect: "1", reference: ref(`derived/action-${file}-${index + 1}.png`) },
    {
      label: `${name} (${colour}, czarno-biały rewers)`,
      aspect: "1",
      reference: ref(`derived/action-back-${index + 1}.png`),
    },
  ]);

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
      { label: "Rewers", aspect: "2/3", reference: ref("derived/gift-back.png") },
      { label: "Rewers bez napisu", aspect: "2/3", reference: ref("derived/gift-back-clean.png") },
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
    id: "actions",
    title: "Kafelki akcji (żółte i fioletowe)",
    reference: ref("whatsericplaying/action-tokens.jpg"),
    referenceCaption: "What's Eric Playing: kafelki akcji",
    items: [...actionTiles("żółty", "yellow"), ...actionTiles("fioletowy", "purple")],
  },
];
