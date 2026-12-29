import { useState } from "react";

import { FighterCard } from "@/components/fighter-card.tsx";
import { PersonaAvatar } from "@/components/persona.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NO_AVATAR, useOpponentAvatar } from "@/components/use-opponent-avatar.ts";
import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";
import type { Persona } from "@/personas.ts";
import { AVATAR_IDS, avatarPersona, personaFor } from "@/personas.ts";

const TILE = "flex min-w-0 cursor-pointer flex-col items-center gap-1 rounded-xl p-1 text-center disabled:opacity-30";

const TileImage = ({ persona }: { persona: Persona | undefined }) =>
  persona === undefined ? (
    <span className="grid aspect-square w-full place-items-center rounded-full bg-raised text-2xl text-text-2">—</span>
  ) : (
    <PersonaAvatar persona={persona} className="size-auto w-full" />
  );

const AvatarTile = ({
  id,
  checked,
  taken,
  onPick,
}: {
  id: string;
  checked: boolean;
  taken: boolean;
  onPick: () => void;
}) => {
  const t = useT();
  const persona = avatarPersona(id);
  return (
    <button
      type="button"
      disabled={taken}
      aria-pressed={checked}
      onClick={onPick}
      className={cn(TILE, checked ? "bg-raised ring-2 ring-primary" : "hover:bg-raised")}
    >
      <TileImage persona={persona} />
      <span className="w-full truncate text-xs font-semibold">
        {persona ? t(persona.titleKey) : t("game.persona.noAvatar")}
      </span>
    </button>
  );
};

interface AvatarDialogProps {
  label: string;
  open: boolean;
  param: string;
  taken: string | undefined;
  onOpenChange: (open: boolean) => void;
  onPick: (id: string) => void;
}

const AvatarDialog = ({ label, open, param, taken, onOpenChange, onPick }: AvatarDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="sm:max-w-[820px]">
      <DialogHeader>
        <DialogTitle>{label}</DialogTitle>
      </DialogHeader>
      <div className="grid max-h-[70vh] grid-cols-3 gap-1 overflow-y-auto p-1 sm:grid-cols-5">
        {[NO_AVATAR, ...AVATAR_IDS].map((id) => (
          <AvatarTile
            key={id}
            id={id}
            checked={param === id}
            taken={id === taken}
            onPick={() => {
              onPick(id);
            }}
          />
        ))}
      </div>
    </DialogContent>
  </Dialog>
);

const CurrentAvatar = ({
  label,
  current,
  onOpen,
}: {
  label: string;
  current: Persona | undefined;
  onOpen: () => void;
}) => {
  const t = useT();
  return (
    <FighterCard
      label={label}
      persona={current}
      fallbackTitle={t("game.persona.noAvatar")}
      showLevel={false}
      bio={current ? t(current.bioKey) : undefined}
      onClick={onOpen}
    />
  );
};

export const AvatarField = ({ label, botName }: { label: string; botName: string }) => {
  const [open, setOpen] = useState(false);
  const [param, setParam] = useOpponentAvatar(botName);
  const current = avatarPersona(param);
  return (
    <>
      <CurrentAvatar
        label={label}
        current={current}
        onOpen={() => {
          setOpen(true);
        }}
      />
      <AvatarDialog
        label={label}
        open={open}
        param={param}
        taken={personaFor(botName)?.id}
        onOpenChange={setOpen}
        onPick={(id) => {
          void setParam(id, { history: "replace" });
          setOpen(false);
        }}
      />
    </>
  );
};
