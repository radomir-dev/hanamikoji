import { AvatarField } from "@/components/avatar-field.tsx";
import { PersonaPicker } from "@/components/persona-picker.tsx";
import { Versus } from "@/components/versus.tsx";
import { useT } from "@/lib/i18n/use-t.ts";

import { HandSlots } from "./hand-slots.tsx";
import type { BotOption, Card } from "./types.ts";

interface FieldsProps {
  setupBot: string;
  bots: BotOption[];
  setupFirst: number;
  hand: Card[];
  onRemove: (index: number) => void;
  onBotChange: (value: string) => void;
  onFirstChange: (value: number) => void;
}

export const Fields = ({ setupBot, bots, setupFirst, hand, onRemove, onBotChange, onFirstChange }: FieldsProps) => {
  const t = useT();
  return (
    <>
      <Versus
        left={<AvatarField label={t("common.opponent")} botName={setupBot} />}
        right={<PersonaPicker label={t("common.bot")} botName={setupBot} bots={bots} onBotChange={onBotChange} />}
        rightFooter={
          <div className="max-md:hidden">
            <HandSlots hand={hand} onRemove={onRemove} />
          </div>
        }
        first={setupFirst}
        onFirstChange={onFirstChange}
      />
      <div className="md:hidden">
        <HandSlots hand={hand} onRemove={onRemove} />
      </div>
    </>
  );
};

export const RoundNote = ({ round, firstPlayer }: { round: number; firstPlayer: number }) => {
  const t = useT();
  const starter = firstPlayer === 1 ? t("common.bot") : t("common.opponent");
  return (
    <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-accent-soft px-3.5 py-3 font-semibold text-primary [&_span+span]:font-medium [&_span+span]:opacity-80">
      <span>{t("game.round.short", { round })}</span>
      <span>{t("game.round.starts", { starter })}</span>
    </div>
  );
};
