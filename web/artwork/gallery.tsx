import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useState } from "react";
import type { ReactNode } from "react";

import { CssArtCard, CssArtPage } from "@/components/artwork/css-art-card.tsx";
import { GEISHA_STYLES } from "@/components/artwork/geisha-palette.ts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import type { MessageKey } from "@/lib/i18n/messages-en.ts";
import { useT } from "@/lib/i18n/use-t.ts";
import type { Translate } from "@/lib/i18n/use-t.ts";

import { ART_NAMES, GIFT_LABELS } from "./art-names.ts";
import { Avatars, SmallCards } from "./gallery-small.tsx";
import { Pager } from "./pagination.tsx";

interface GalleryCard {
  key: string;
  name: string;
  label?: string;
  labelKey?: MessageKey;
}

const TAB_VALUES = ["kafelki", "zeton", "gejsze", "prezenty", "rewers", "male-karty", "awatary"] as const;

type TabValue = (typeof TAB_VALUES)[number];

interface GroupSpec {
  value: TabValue;
  titleKey: MessageKey;
  cards: readonly GalleryCard[];
}

const GROUPS: readonly GroupSpec[] = [
  {
    value: "gejsze",
    titleKey: "artwork.tab.geishas",
    cards: GEISHA_STYLES.map((style) => ({
      key: style.name,
      name: ART_NAMES[style.gift].toLowerCase(),
      label: style.name,
    })),
  },
  {
    value: "prezenty",
    titleKey: "artwork.tab.gifts",
    cards: GEISHA_STYLES.map((style) => ({
      key: style.gift,
      name: `podarunek_${ART_NAMES[style.gift].toLowerCase()}`,
      labelKey: GIFT_LABELS[style.gift],
    })),
  },
  {
    value: "rewers",
    titleKey: "artwork.tab.reverse",
    cards: [{ key: "rewers", name: "rewers", labelKey: "artwork.tab.reverse" }],
  },
];

const cardLabel = (card: GalleryCard, t: Translate): string =>
  card.labelKey === undefined ? (card.label ?? "") : t(card.labelKey);

const Cards = ({ cards }: { cards: readonly GalleryCard[] }) => {
  const t = useT();
  const [page, setPage] = useState(0);
  const card = cards[page];
  if (card === undefined) {
    return null;
  }
  const label = cardLabel(card, t);
  return (
    <div className="flex flex-col gap-4">
      <figure className="m-0 flex flex-col gap-1.5" style={{ width: "min(100%, calc((100dvh - 290px) * 2 / 3))" }}>
        <CssArtCard name={card.name} label={label} />
        <figcaption className="text-xs text-muted-foreground">{label}</figcaption>
      </figure>
      <Pager page={page} pageCount={cards.length} onPage={setPage} />
    </div>
  );
};

interface TabSpec {
  value: TabValue;
  labelKey: MessageKey;
  render: (t: Translate) => ReactNode;
}

const TABS: readonly TabSpec[] = [
  {
    value: "kafelki",
    labelKey: "artwork.tab.tiles",
    render: (t) => <CssArtPage name="kafelki_akcji" label={t("artwork.tab.tiles")} />,
  },
  {
    value: "zeton",
    labelKey: "artwork.tab.token",
    render: (t) => <CssArtPage name="zeton_przychylnosci" label={t("artwork.tab.token")} />,
  },
  ...GROUPS.map((group): TabSpec => ({
    value: group.value,
    labelKey: group.titleKey,
    render: () => <Cards cards={group.cards} />,
  })),
  { value: "male-karty", labelKey: "artwork.tab.smallCards", render: () => <SmallCards /> },
  { value: "awatary", labelKey: "artwork.tab.avatars", render: () => <Avatars /> },
];

const isTabValue = (value: unknown): value is TabValue =>
  typeof value === "string" && TAB_VALUES.some((item) => item === value);

export const Gallery = () => {
  const t = useT();
  const [tab, setTab] = useQueryState("tab", parseAsStringLiteral(TAB_VALUES).withDefault("kafelki"));
  return (
    <Tabs
      value={tab}
      onValueChange={(value) => {
        if (isTabValue(value)) {
          void setTab(value);
        }
      }}
      className="gap-4"
    >
      <TabsList className="flex-wrap">
        {TABS.map((item) => (
          <TabsTrigger key={item.value} value={item.value}>
            {t(item.labelKey)}
          </TabsTrigger>
        ))}
      </TabsList>
      {TABS.map((item) => (
        <TabsContent key={item.value} value={item.value}>
          {tab === item.value ? item.render(t) : null}
        </TabsContent>
      ))}
    </Tabs>
  );
};
