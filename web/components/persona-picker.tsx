import { useState } from "react";

import { FighterCard } from "@/components/fighter-card.tsx";
import { LevelPips, PersonaAvatar } from "@/components/persona.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useT } from "@/lib/i18n/use-t.ts";
import type { Translate } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";
import { MEME_BOTS, personaFor } from "@/personas.ts";

export interface PickableBot {
  name: string;
  language: string;
  source: string;
  wins: number | null;
  games: number | null;
}

const technical = (bot: PickableBot, t: Translate): string[] => {
  const lines = [bot.name];
  if (bot.wins !== null && bot.games !== null && bot.games > 0) {
    lines.push(
      t("game.persona.winRate", {
        percent: Math.round((bot.wins / bot.games) * 100),
        wins: bot.wins,
        games: bot.games,
      })
    );
  }
  return lines;
};

const PersonaCard = ({ bot, checked, onPick }: { bot: PickableBot; checked: boolean; onPick: () => void }) => {
  const t = useT();
  const persona = personaFor(bot.name);
  const tooltip = persona ? `${t(persona.titleKey)} — ${t(persona.bioKey)}` : bot.name;
  return (
    <button
      type="button"
      aria-pressed={checked}
      title={tooltip}
      onClick={onPick}
      className={cn(
        "flex w-full cursor-pointer items-center gap-3 rounded-xl border bg-surface p-2.5 text-left",
        checked ? "border-primary ring-2 ring-primary" : "border-line hover:bg-raised"
      )}
    >
      {persona ? <PersonaAvatar persona={persona} className="size-14" /> : <span className="size-14 shrink-0" />}
      <span className="flex min-w-0 flex-col gap-1">
        <span className="flex items-center gap-2">
          <strong className="truncate text-sm">{persona ? t(persona.titleKey) : bot.name}</strong>
          {persona ? <LevelPips level={persona.level} /> : null}
        </span>
        {persona ? <span className="text-xs leading-snug text-text-2">{t(persona.bioKey)}</span> : null}
        <span className="truncate font-mono text-[11px] text-text-2">{technical(bot, t).join(" · ")}</span>
      </span>
    </button>
  );
};

interface PersonaPickerProps {
  label: string;
  botName: string;
  bots: PickableBot[];
  onBotChange: (value: string) => void;
}

interface GridProps {
  bots: PickableBot[];
  botName: string;
  onPick: (name: string) => void;
}

const CardColumns = ({ bots, botName, onPick }: GridProps) => (
  <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
    {bots.map((bot) => (
      <PersonaCard
        key={bot.name}
        bot={bot}
        checked={bot.name === botName}
        onPick={() => {
          onPick(bot.name);
        }}
      />
    ))}
  </div>
);

const PersonaGrid = ({ bots, botName, onPick }: GridProps) => {
  const t = useT();
  const memes = bots.filter((bot) => MEME_BOTS.includes(bot.name));
  return (
    <div className="flex max-h-[60vh] flex-col gap-2 overflow-y-auto pr-1">
      <CardColumns bots={bots.filter((bot) => !MEME_BOTS.includes(bot.name))} botName={botName} onPick={onPick} />
      {memes.length === 0 ? null : (
        <>
          <h3 className="mt-2 text-xs font-semibold tracking-wide text-text-2 uppercase">
            {t("game.persona.memeBots")}
          </h3>
          <CardColumns bots={memes} botName={botName} onPick={onPick} />
        </>
      )}
    </div>
  );
};

export const PersonaDialog = ({
  label,
  open,
  onOpenChange,
  ...grid
}: {
  label: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bots: PickableBot[];
  botName: string;
  onPick: (name: string) => void;
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="sm:max-w-[820px]">
      <DialogHeader>
        <DialogTitle>{label}</DialogTitle>
      </DialogHeader>
      <PersonaGrid {...grid} />
    </DialogContent>
  </Dialog>
);

const CurrentFighter = ({ label, bot, onOpen }: { label: string; bot: PickableBot; onOpen: () => void }) => {
  const t = useT();
  const persona = personaFor(bot.name);
  return (
    <FighterCard
      label={label}
      persona={persona}
      fallbackTitle={bot.name}
      bio={persona ? t(persona.bioKey) : undefined}
      tech={technical(bot, t)}
      onClick={onOpen}
    />
  );
};

export const PersonaPicker = ({ label, botName, bots, onBotChange }: PersonaPickerProps) => {
  const [open, setOpen] = useState(false);
  const current = bots.find((bot) => bot.name === botName) ?? bots[0];
  return (
    <>
      {current === undefined ? null : (
        <CurrentFighter
          label={label}
          bot={current}
          onOpen={() => {
            setOpen(true);
          }}
        />
      )}
      <PersonaDialog
        label={label}
        open={open}
        onOpenChange={setOpen}
        bots={bots}
        botName={botName}
        onPick={(name) => {
          onBotChange(name);
          setOpen(false);
        }}
      />
    </>
  );
};
