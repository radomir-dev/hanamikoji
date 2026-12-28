import { lazy, Suspense } from "react";

const LazyArtwork = import.meta.env.DEV
  ? lazy(async () => await import("./artwork-app.tsx").then((m) => ({ default: m.ArtworkApp })))
  : null;

export const ArtworkRoute = () =>
  LazyArtwork === null ? null : (
    <Suspense fallback={null}>
      <LazyArtwork />
    </Suspense>
  );
