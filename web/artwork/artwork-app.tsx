import { useT } from "@/lib/i18n/use-t.ts";

import { Gallery } from "./gallery.tsx";

export const ArtworkApp = () => {
  const t = useT();
  return (
    <main className="flex w-full flex-col gap-6 px-5 pt-4 pb-10">
      <h1 className="font-serif text-2xl">{t("artwork.title")}</h1>
      <Gallery />
    </main>
  );
};
