import { parseAsBoolean, useQueryState } from "nuqs";

import { Button } from "@/components/ui/button.tsx";

import { Gallery } from "./gallery.tsx";

export const ArtworkApp = () => {
  const [animated, setAnimated] = useQueryState("anim", parseAsBoolean.withDefault(false));
  return (
    <main className="flex w-full flex-col gap-6 px-5 pt-4 pb-10">
      <div className="flex items-center gap-2">
        <h1 className="mr-4 font-serif text-2xl">Grafiki</h1>
        <Button
          size="sm"
          variant={animated ? "default" : "outline"}
          onClick={() => {
            void setAnimated(!animated);
          }}
        >
          Animacje: {animated ? "włączone" : "wyłączone"}
        </Button>
      </div>
      <Gallery animated={animated} />
    </main>
  );
};
