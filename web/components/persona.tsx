import { cn } from "@/lib/utils";
import type { Persona } from "@/personas.ts";

export const LevelPips = ({ level }: { level: number }) => (
  <span className="inline-flex gap-[3px]" title={`Poziom ${level}/5`}>
    <span className="sr-only">{`Poziom ${level} z 5`}</span>
    {[1, 2, 3, 4, 5].map((pip) => (
      <span key={pip} className={cn("size-[7px] rounded-full", pip <= level ? "bg-primary" : "bg-line")} />
    ))}
  </span>
);

export const PersonaAvatar = ({ persona, className }: { persona: Persona; className?: string }) => (
  <img
    src={persona.avatar}
    alt=""
    width={256}
    height={256}
    loading="lazy"
    decoding="async"
    draggable={false}
    className={cn("block aspect-square shrink-0 rounded-full bg-raised object-cover", className)}
  />
);

export const PersonaBadge = ({ persona }: { persona: Persona }) => (
  <span className="inline-flex items-center gap-2">
    <PersonaAvatar persona={persona} className="size-9" />
    <span className="flex flex-col gap-0.5">
      <span className="text-[13px] leading-none font-semibold normal-case">{persona.title}</span>
      <LevelPips level={persona.level} />
    </span>
  </span>
);
