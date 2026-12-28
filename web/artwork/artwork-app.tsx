import { useRef } from "react";

import { ArtPlaceholder } from "@/components/artwork/art-placeholder.tsx";

import { SECTIONS } from "./catalog.tsx";
import type { ArtItem, ArtSection } from "./catalog.tsx";
import { useSimilarity } from "./use-similarity.ts";

const SimilarityBadge = ({ score }: { score: number | null }) => (
  <div className="flex flex-col gap-1 text-xs">
    <span className="font-semibold">Podobieństwo: {score === null ? "—" : `${score}%`}</span>
    <span className="h-1.5 overflow-hidden rounded-full bg-raised">
      <span className="block h-full bg-primary" style={{ width: `${score ?? 0}%` }} />
    </span>
  </div>
);

const ItemCell = ({ item }: { item: ArtItem }) => {
  const host = useRef<HTMLDivElement>(null);
  const score = useSimilarity(item, host);
  return (
    <figure className="m-0 flex w-36 flex-col gap-1.5">
      <div ref={host} className="w-full">
        {item.render === undefined ? (
          <ArtPlaceholder label={item.label} aspect={item.aspect} round={item.round} />
        ) : (
          item.render()
        )}
      </div>
      {item.reference === undefined ? null : (
        <img className="w-full rounded-md border border-line" src={item.reference} alt={`Wzorzec: ${item.label}`} />
      )}
      <SimilarityBadge score={score} />
    </figure>
  );
};

const SectionRow = ({ section }: { section: ArtSection }) => (
  <section id={section.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-6 max-md:grid-cols-1">
    <figure className="m-0 flex flex-col gap-1.5">
      <img className="w-full rounded-lg border border-line" src={section.reference} alt={section.referenceCaption} />
      <figcaption className="text-xs text-muted-foreground">{section.referenceCaption}</figcaption>
    </figure>
    <div>
      <h2 className="mb-3 font-serif text-lg">{section.title}</h2>
      <div className="grid grid-cols-[repeat(auto-fill,9rem)] gap-4">
        {section.items.map((item) => (
          <ItemCell key={item.label} item={item} />
        ))}
      </div>
    </div>
  </section>
);

export const ArtworkApp = () => (
  <main className="mx-auto flex w-full max-w-[1460px] flex-col gap-10 px-5 pt-4 pb-10">
    <h1 className="font-serif text-2xl">Grafiki: wzorzec obok komponentu</h1>
    {SECTIONS.map((section) => (
      <SectionRow key={section.id} section={section} />
    ))}
  </main>
);
