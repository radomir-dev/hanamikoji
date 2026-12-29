import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";
import type { Persona } from "@/personas.ts";

export const LevelPips = ({ level }: { level: number }) => {
  const t = useT();
  return (
    <span className="inline-flex gap-[3px]" title={t("game.persona.levelTitle", { level })}>
      <span className="sr-only">{t("game.persona.levelSr", { level })}</span>
      {[1, 2, 3, 4, 5].map((pip) => (
        <span key={pip} className={cn("size-[7px] rounded-full", pip <= level ? "bg-primary" : "bg-line")} />
      ))}
    </span>
  );
};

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

export const PersonaBadge = ({ persona }: { persona: Persona }) => {
  const t = useT();
  return (
    <span className="inline-flex items-center gap-2">
      <PersonaAvatar persona={persona} className="size-9" />
      <span className="flex flex-col gap-0.5">
        <span className="text-[13px] leading-none font-semibold normal-case">{t(persona.titleKey)}</span>
        <LevelPips level={persona.level} />
      </span>
    </span>
  );
};
