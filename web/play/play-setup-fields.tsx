import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import type { PlayBotOption, PlayMode } from "./types.ts";

export const FIELD_LABEL = "mb-2 block text-[11px] font-bold tracking-[0.09em] text-text-2 uppercase";

const botLabel = (bot: PlayBotOption): string => {
  const parts = [bot.name];
  if (bot.wins !== null && bot.games !== null && bot.games > 0) {
    parts.push(`${bot.wins}/${bot.games} (${Math.round((bot.wins / bot.games) * 100)}%)`);
  }
  if (bot.language) {
    parts.push(bot.language);
  }
  return parts.join(" — ");
};

interface BotFieldProps {
  id: string;
  label: string;
  botName: string;
  bots: PlayBotOption[];
  onBotChange: (value: string) => void;
}

export const BotField = ({ id, label, botName, bots, onBotChange }: BotFieldProps) => (
  <div>
    <Label className={FIELD_LABEL} htmlFor={id}>
      {label}
    </Label>
    <Select
      items={bots.map((bot) => ({ label: botLabel(bot), value: bot.name }))}
      value={botName}
      onValueChange={(next: string | null) => {
        if (next !== null) {
          onBotChange(next);
        }
      }}
    >
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {bots.map((bot) => (
          <SelectItem key={bot.name} value={bot.name}>
            {botLabel(bot)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
);

const SEGMENT_SPAN =
  "block rounded-[7px] px-[18px] py-[7px] text-[13px] font-semibold peer-checked:bg-surface peer-checked:text-primary peer-checked:shadow-[0_1px_4px_rgba(0,0,0,0.18)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-primary";

const Segment = ({
  name,
  value,
  label,
  checked,
  onPick,
}: {
  name: string;
  value: string;
  label: string;
  checked: boolean;
  onPick: (value: string) => void;
}) => (
  <Label className="relative cursor-pointer">
    <input
      type="radio"
      name={name}
      value={value}
      className="peer absolute inset-0 cursor-pointer opacity-0"
      checked={checked}
      onChange={() => {
        onPick(value);
      }}
    />
    <span className={SEGMENT_SPAN}>{label}</span>
  </Label>
);

const SegmentedField = ({
  name,
  title,
  options,
  value,
  onChange,
}: {
  name: string;
  title?: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) => (
  <div>
    {title === undefined ? null : <span className={FIELD_LABEL}>{title}</span>}
    <div className="inline-flex gap-[3px] rounded-[10px] border border-line bg-raised p-[3px]">
      {options.map((option) => (
        <Segment
          key={option.value}
          name={name}
          value={option.value}
          label={option.label}
          checked={value === option.value}
          onPick={onChange}
        />
      ))}
    </div>
  </div>
);

export const ModeField = ({ mode, onChange }: { mode: PlayMode; onChange: (mode: PlayMode) => void }) => (
  <SegmentedField
    name="play-mode"
    options={[
      { value: "human", label: "Człowiek vs bot" },
      { value: "bots", label: "Bot vs bot" },
    ]}
    value={mode}
    onChange={(value) => {
      onChange(value === "bots" ? "bots" : "human");
    }}
  />
);

export const FirstPlayerField = ({
  first,
  zeroLabel,
  oneLabel,
  onChange,
}: {
  first: number;
  zeroLabel: string;
  oneLabel: string;
  onChange: (value: number) => void;
}) => (
  <SegmentedField
    name="play-first"
    title="Pierwszy gracz"
    options={[
      { value: "0", label: zeroLabel },
      { value: "1", label: oneLabel },
    ]}
    value={String(first)}
    onChange={(value) => {
      onChange(value === "1" ? 1 : 0);
    }}
  />
);
