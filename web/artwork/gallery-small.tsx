import { useState } from "react";

import { PersonaAvatar } from "@/components/persona.tsx";
import type { MessageKey } from "@/lib/i18n/messages-en.ts";
import { useT } from "@/lib/i18n/use-t.ts";
import { ARTWORK_AVATAR_IDS, avatarPersona } from "@/personas.ts";

import { Pager } from "./pagination.tsx";

const MINI_NAMES: readonly { slug: string; labelKey: MessageKey }[] = [
  { slug: "flet", labelKey: "artwork.mini.flet" },
  { slug: "wachlarz", labelKey: "artwork.mini.wachlarz" },
  { slug: "zwoj", labelKey: "artwork.mini.zwoj" },
  { slug: "shamisen", labelKey: "artwork.mini.shamisen" },
  { slug: "parasol", labelKey: "artwork.mini.parasol" },
  { slug: "herbata", labelKey: "artwork.mini.herbata" },
  { slug: "spinka", labelKey: "artwork.mini.spinka" },
  { slug: "rewers", labelKey: "artwork.mini.rewers" },
];

export const SmallCards = () => {
  const t = useT();
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-serif text-lg">{t("artwork.tab.smallCards")}</h2>
      <div className="flex flex-wrap gap-4">
        {MINI_NAMES.map((item) => {
          const label = t(item.labelKey);
          return (
            <figure key={item.slug} className="m-0 flex flex-col items-center gap-1.5">
              <img
                src={`${import.meta.env.BASE_URL}mini/${item.slug}.svg`}
                alt={label}
                className="aspect-[2/3] w-24 rounded-lg shadow-card"
              />
              <figcaption className="text-xs text-muted-foreground">{label}</figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
};

const AVATARS_PER_PAGE = 6;

const AvatarGrid = ({ ids }: { ids: readonly string[] }) => {
  const t = useT();
  return (
    <div className="grid grid-cols-3 justify-items-center gap-6">
      {ids.map((id) => {
        const persona = avatarPersona(id);
        return persona === undefined ? null : (
          <figure
            key={id}
            className="m-0 flex flex-col items-center gap-2"
            style={{ width: "min(100%, calc((100dvh - 22rem) / 2))" }}
          >
            <PersonaAvatar persona={persona} className="w-full" />
            <figcaption className="text-sm text-muted-foreground">
              {id} · {t(persona.titleKey)}
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
};

export const Avatars = () => {
  const t = useT();
  const [page, setPage] = useState(0);
  const pageCount = Math.ceil(ARTWORK_AVATAR_IDS.length / AVATARS_PER_PAGE);
  const visible = ARTWORK_AVATAR_IDS.slice(page * AVATARS_PER_PAGE, (page + 1) * AVATARS_PER_PAGE);
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <h2 className="mr-auto font-serif text-lg">{t("artwork.tab.avatars")}</h2>
        <Pager page={page} pageCount={pageCount} onPage={setPage} />
      </div>
      <AvatarGrid ids={visible} />
    </section>
  );
};
