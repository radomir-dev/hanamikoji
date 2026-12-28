import { PersonaAvatar } from "@/components/persona.tsx";
import { AVATAR_IDS, avatarPersona } from "@/personas.ts";

const MINI_NAMES = ["flet", "wachlarz", "zwoj", "shamisen", "parasol", "herbata", "spinka", "rewers"] as const;

export const SmallCards = () => (
  <section className="flex flex-col gap-3">
    <h2 className="font-serif text-lg">Małe karty</h2>
    <div className="flex flex-wrap gap-4">
      {MINI_NAMES.map((name) => (
        <figure key={name} className="m-0 flex flex-col items-center gap-1.5">
          <img
            src={`${import.meta.env.BASE_URL}mini/${name}.svg`}
            alt={name}
            className="aspect-[2/3] w-24 rounded-lg shadow-card"
          />
          <figcaption className="text-xs text-muted-foreground">{name}</figcaption>
        </figure>
      ))}
    </div>
  </section>
);

export const Avatars = () => (
  <section className="flex flex-col gap-3">
    <h2 className="font-serif text-lg">Awatary</h2>
    <div className="grid items-start gap-4" style={{ gridTemplateColumns: "repeat(auto-fill, 7rem)" }}>
      {AVATAR_IDS.map((id) => {
        const persona = avatarPersona(id);
        return persona === undefined ? null : (
          <figure key={id} className="m-0 flex flex-col items-center gap-1.5">
            <PersonaAvatar persona={persona} className="w-full" />
            <figcaption className="text-xs text-muted-foreground">
              {id} · {persona.title}
            </figcaption>
          </figure>
        );
      })}
    </div>
  </section>
);
