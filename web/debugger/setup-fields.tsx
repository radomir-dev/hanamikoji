import { AvatarField } from "@/components/avatar-field.tsx";
import { PersonaPicker } from "@/components/persona-picker.tsx";
import { Versus } from "@/components/versus.tsx";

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

export const Fields = ({ setupBot, bots, setupFirst, hand, onRemove, onBotChange, onFirstChange }: FieldsProps) => (
  <Versus
    left={<AvatarField label="Przeciwnik" botName={setupBot} />}
    right={<PersonaPicker label="Bot" botName={setupBot} bots={bots} onBotChange={onBotChange} />}
    rightFooter={<HandSlots hand={hand} onRemove={onRemove} />}
    first={setupFirst}
    onFirstChange={onFirstChange}
  />
);

export const RoundNote = ({ round, firstPlayer }: { round: number; firstPlayer: number }) => {
  const starter = firstPlayer === 1 ? "Bot" : "Przeciwnik";
  return (
    <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-accent-soft px-3.5 py-3 font-semibold text-primary [&_span+span]:font-medium [&_span+span]:opacity-80">
      <span>Runda {round}</span>
      <span>Zaczyna: {starter}</span>
    </div>
  );
};
