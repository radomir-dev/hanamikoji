import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import type { BotOption } from "./types.ts";

const FIELD_LABEL = "mb-2 block text-[11px] font-bold tracking-[0.09em] text-text-2 uppercase";

interface BotFieldProps {
  setupBot: string;
  bots: BotOption[];
  onBotChange: (value: string) => void;
}

const resultLabel = (bot: BotOption) => {
  if (bot.wins === null || bot.games === null || bot.games <= 0) {
    return "";
  }
  return `${bot.wins}/${bot.games} (${Math.round((bot.wins / bot.games) * 100)}%)`;
};

const botLabel = (bot: BotOption) => {
  const parts = [bot.name];
  const result = resultLabel(bot);
  if (result !== "") {
    parts.push(result);
  }
  if (bot.language) {
    parts.push(bot.language);
  }
  return parts.join(" — ");
};

const BotField = ({ setupBot, bots, onBotChange }: BotFieldProps) => {
  const items = bots.map((bot) => ({ label: botLabel(bot), value: bot.name }));
  const handleBotChange = (value: string | null) => {
    if (value !== null) {
      onBotChange(value);
    }
  };
  return (
    <div>
      <Label className={FIELD_LABEL} htmlFor="bot-select">
        Bot
      </Label>
      <Select items={items} value={setupBot} onValueChange={handleBotChange}>
        <SelectTrigger id="bot-select" className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

interface FirstPlayerFieldProps {
  setupFirst: number;
  onFirstChange: (value: number) => void;
}

const SEGMENT_SPAN =
  "block rounded-[7px] px-[18px] py-[7px] text-[13px] font-semibold peer-checked:bg-surface peer-checked:text-primary peer-checked:shadow-[0_1px_4px_rgba(0,0,0,0.18)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-primary";

const SegmentOption = ({
  value,
  label,
  checked,
  onPick,
}: {
  value: number;
  label: string;
  checked: boolean;
  onPick: (value: number) => void;
}) => (
  <Label className="relative cursor-pointer">
    <input
      type="radio"
      name="setup-first"
      value={String(value)}
      className="peer absolute inset-0 cursor-pointer opacity-0"
      checked={checked}
      onChange={() => {
        onPick(value);
      }}
    />
    <span className={SEGMENT_SPAN}>{label}</span>
  </Label>
);

const FirstPlayerField = ({ setupFirst, onFirstChange }: FirstPlayerFieldProps) => (
  <div>
    <span className={FIELD_LABEL}>Pierwszy gracz</span>
    <div className="inline-flex gap-[3px] rounded-[10px] border border-line bg-raised p-[3px]">
      <SegmentOption value={0} label="Przeciwnik" checked={setupFirst === 0} onPick={onFirstChange} />
      <SegmentOption value={1} label="Bot" checked={setupFirst === 1} onPick={onFirstChange} />
    </div>
  </div>
);

interface FieldsProps {
  setupBot: string;
  bots: BotOption[];
  setupFirst: number;
  onBotChange: (value: string) => void;
  onFirstChange: (value: number) => void;
}

export const Fields = ({ setupBot, bots, setupFirst, onBotChange, onFirstChange }: FieldsProps) => (
  <div className="mb-5 grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-5 max-sm:grid-cols-1 max-sm:gap-4">
    <BotField setupBot={setupBot} bots={bots} onBotChange={onBotChange} />
    <FirstPlayerField setupFirst={setupFirst} onFirstChange={onFirstChange} />
  </div>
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
