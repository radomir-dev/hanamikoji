import { PersonaPicker } from "@/components/persona-picker.tsx";
import { Label } from "@/components/ui/label";
import { useT } from "@/lib/i18n/use-t.ts";

import type { PlayBotOption, PlayMode } from "./types.ts";

export const FIELD_LABEL = "mb-2 block text-[11px] font-bold tracking-[0.09em] text-text-2 uppercase";

interface BotFieldProps {
  label: string;
  botName: string;
  bots: PlayBotOption[];
  onBotChange: (value: string) => void;
}

export const BotField = ({ label, botName, bots, onBotChange }: BotFieldProps) => (
  <PersonaPicker label={label} botName={botName} bots={bots} onBotChange={onBotChange} />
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

export const ModeField = ({ mode, onChange }: { mode: PlayMode; onChange: (mode: PlayMode) => void }) => {
  const t = useT();
  if (import.meta.env.VITE_PUBLIC === "1") {
    return null;
  }
  return (
    <SegmentedField
      name="play-mode"
      options={[
        { value: "human", label: t("play.setup.mode.human") },
        { value: "bots", label: t("play.setup.mode.bots") },
      ]}
      value={mode}
      onChange={(value) => {
        onChange(value === "bots" ? "bots" : "human");
      }}
    />
  );
};
