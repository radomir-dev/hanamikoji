import { LevelPips, PersonaAvatar } from "@/components/persona.tsx";
import { useT } from "@/lib/i18n/use-t.ts";
import type { Persona } from "@/personas.ts";

interface FighterCardProps {
  label: string;
  persona: Persona | undefined;
  fallbackTitle: string;
  bio?: string;
  tech?: readonly string[];
  showLevel?: boolean;
  onClick: () => void;
}

const FighterAvatar = ({ persona }: { persona: Persona | undefined }) =>
  persona === undefined ? (
    <span className="grid size-20 place-items-center rounded-full border border-dashed border-line text-text-2 max-md:size-12 sm:size-24">
      —
    </span>
  ) : (
    <PersonaAvatar
      persona={persona}
      className="size-[clamp(72px,14vh,150px)] ring-2 ring-primary md:size-20 lg:size-24"
    />
  );

const FighterTech = ({ tech }: { tech?: readonly string[] }) => (
  <span className="flex h-9 max-w-full flex-col font-mono text-[11px] leading-snug text-text-2 max-md:h-auto max-md:text-[11px]">
    {tech?.map((line) => (
      <span key={line} className="truncate">
        {line}
      </span>
    ))}
  </span>
);

const FighterInfo = ({
  persona,
  fallbackTitle,
  bio,
  tech,
  showLevel,
}: {
  persona: Persona | undefined;
  fallbackTitle: string;
  bio?: string;
  tech?: readonly string[];
  showLevel: boolean;
}) => {
  const t = useT();
  return (
    <>
      <strong className="font-serif text-lg leading-tight max-md:text-lg">
        {persona ? t(persona.titleKey) : fallbackTitle}
      </strong>
      <span className="flex h-3 items-center max-md:h-2">
        {persona === undefined || !showLevel ? null : <LevelPips level={persona.level} />}
      </span>
      <span className="h-10 text-[12px] leading-snug text-text-2 max-md:h-auto max-md:text-xs max-md:leading-snug">
        {bio}
      </span>
      <FighterTech tech={tech} />
    </>
  );
};

export const FighterCard = ({
  label,
  persona,
  fallbackTitle,
  bio,
  tech,
  showLevel = true,
  onClick,
}: FighterCardProps) => (
  <button
    type="button"
    onClick={onClick}
    className="flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl p-3 text-center hover:bg-surface max-md:gap-0.5 max-md:rounded-xl max-md:p-2 short:gap-0.5 short:p-2"
  >
    <span className="text-[11px] font-bold tracking-[0.16em] text-primary uppercase max-md:text-xs">{label}</span>
    <FighterAvatar persona={persona} />
    <FighterInfo persona={persona} fallbackTitle={fallbackTitle} bio={bio} tech={tech} showLevel={showLevel} />
  </button>
);
