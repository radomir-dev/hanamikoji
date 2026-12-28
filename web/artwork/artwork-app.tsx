import { useRef } from "react";
import type { ReactNode } from "react";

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

const Frame = ({ fixed, children }: { fixed: boolean; children: ReactNode }) => (
  <div className={fixed ? "flex h-24 w-full justify-center" : ""}>{children}</div>
);

const ItemCell = ({ item, fixed }: { item: ArtItem; fixed: boolean }) => {
  const host = useRef<HTMLDivElement>(null);
  const score = useSimilarity(item, host);
  const box = fixed ? { height: "100%", aspectRatio: item.aspect } : undefined;
  const width = fixed ? "" : "w-full";
  return (
    <figure className="m-0 flex w-full min-w-0 flex-col gap-1.5">
      <Frame fixed={fixed}>
        <div ref={host} className={width} style={box}>
          {item.render?.() ?? <ArtPlaceholder label={item.label} aspect={item.aspect} round={item.round} />}
        </div>
      </Frame>
      {item.reference === undefined ? null : (
        <Frame fixed={fixed}>
          <img
            className={`${width} rounded-md border border-line`}
            style={box}
            src={item.reference}
            alt={`Wzorzec: ${item.label}`}
          />
        </Frame>
      )}
      <figcaption className="text-[11px] leading-tight text-muted-foreground">{item.label}</figcaption>
      <SimilarityBadge score={score} />
    </figure>
  );
};

const ItemGrid = ({ section }: { section: ArtSection }) => (
  <div
    className="grid items-start gap-4"
    style={{
      gridTemplateColumns:
        section.columns === undefined ? "repeat(auto-fill, 9rem)" : `repeat(${section.columns}, 6rem)`,
    }}
  >
    {section.items.map((item) => (
      <ItemCell key={item.label} item={item} fixed={section.columns !== undefined} />
    ))}
  </div>
);

const SectionRow = ({ section }: { section: ArtSection }) => (
  <section id={section.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,5fr)] gap-6 max-md:grid-cols-1">
    <figure className="m-0 flex flex-col gap-1.5">
      <img className="w-full rounded-lg border border-line" src={section.reference} alt={section.referenceCaption} />
      <figcaption className="text-xs text-muted-foreground">{section.referenceCaption}</figcaption>
    </figure>
    <div>
      <h2 className="mb-3 font-serif text-lg">{section.title}</h2>
      <ItemGrid section={section} />
    </div>
  </section>
);

export const ArtworkApp = () => (
  <main className="flex w-full flex-col gap-10 px-5 pt-4 pb-10">
    <h1 className="font-serif text-2xl">Grafiki: wzorzec obok komponentu</h1>
    {SECTIONS.map((section) => (
      <SectionRow key={section.id} section={section} />
    ))}
  </main>
);
