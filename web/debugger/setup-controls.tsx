import { useState } from "react";

import { PersonaDialog } from "@/components/persona-picker.tsx";
import { PersonaAvatar } from "@/components/persona.tsx";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/use-t.ts";
import { personaFor } from "@/personas.ts";

import type { BotOption } from "./types.ts";

interface SetupControlsProps {
  bots: BotOption[];
  botName: string;
  first: number;
  enabled: boolean;
  onBotChange: (value: string) => void;
  onFirstChange: (value: number) => void;
}

const BotButton = ({ botName, enabled, onOpen }: { botName: string; enabled: boolean; onOpen: () => void }) => {
  const t = useT();
  const persona = personaFor(botName);
  return (
    <Button
      variant="outline"
      className="w-44 justify-start gap-2 max-md:w-full max-md:min-w-0 max-md:gap-1 max-md:px-2 max-md:text-xs"
      disabled={!enabled}
      onClick={onOpen}
    >
      {persona ? (
        <PersonaAvatar persona={persona} className="size-6 max-md:size-5" />
      ) : (
        <span className="size-6 shrink-0" />
      )}
      <span className="truncate">{persona ? t(persona.titleKey) : botName}</span>
    </Button>
  );
};

const BotSelect = ({ bots, botName, enabled, onBotChange }: Omit<SetupControlsProps, "first" | "onFirstChange">) => {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <BotButton
        botName={botName}
        enabled={enabled}
        onOpen={() => {
          setOpen(true);
        }}
      />
      <PersonaDialog
        label={t("common.bot")}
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

const FirstToggle = ({
  first,
  enabled,
  onFirstChange,
}: Pick<SetupControlsProps, "first" | "enabled" | "onFirstChange">) => {
  const t = useT();
  const starter = first === 0 ? t("common.opponent") : t("common.bot");
  return (
    <Button
      variant="outline"
      className="w-44 max-md:w-full max-md:px-2 max-md:text-xs"
      disabled={!enabled}
      onClick={() => {
        onFirstChange(first === 0 ? 1 : 0);
      }}
    >
      {t("game.round.starts", { starter })}
    </Button>
  );
};

export const SetupControls = ({ first, enabled, onFirstChange, ...bot }: SetupControlsProps) => (
  <>
    <BotSelect enabled={enabled} {...bot} />
    <FirstToggle first={first} enabled={enabled} onFirstChange={onFirstChange} />
  </>
);
