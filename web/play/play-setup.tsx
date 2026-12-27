import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import type { PlayBotOption } from "./types.ts";

const FIELD_LABEL = "mb-2 block text-[11px] font-bold tracking-[0.09em] text-text-2 uppercase";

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

const BotSelect = ({
  items,
  value,
  onChange,
}: {
  items: { label: string; value: string }[];
  value: string;
  onChange: (value: string) => void;
}) => (
  <Select
    items={items}
    value={value}
    onValueChange={(next: string | null) => {
      if (next !== null) {
        onChange(next);
      }
    }}
  >
    <SelectTrigger id="play-bot-select" className="w-full">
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
);

const BotField = ({
  botName,
  bots,
  onBotChange,
}: {
  botName: string;
  bots: PlayBotOption[];
  onBotChange: (value: string) => void;
}) => (
  <div>
    <Label className={FIELD_LABEL} htmlFor="play-bot-select">
      Bot
    </Label>
    <BotSelect
      items={bots.map((bot) => ({ label: botLabel(bot), value: bot.name }))}
      value={botName}
      onChange={onBotChange}
    />
  </div>
);

const SEGMENT_SPAN =
  "block rounded-[7px] px-[18px] py-[7px] text-[13px] font-semibold peer-checked:bg-surface peer-checked:text-primary peer-checked:shadow-[0_1px_4px_rgba(0,0,0,0.18)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-primary";

const Segment = ({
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
      name="play-first"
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

const FirstPlayerField = ({ first, onChange }: { first: number; onChange: (value: number) => void }) => (
  <div>
    <span className={FIELD_LABEL}>Pierwszy gracz</span>
    <div className="inline-flex gap-[3px] rounded-[10px] border border-line bg-raised p-[3px]">
      <Segment value={0} label="Ty" checked={first === 0} onPick={onChange} />
      <Segment value={1} label="Bot" checked={first === 1} onPick={onChange} />
    </div>
  </div>
);

const SetupHeading = () => (
  <>
    <p className="mb-2 block text-[11px] font-bold tracking-[0.16em] text-primary uppercase">Gra z botem</p>
    <h1 className="mb-4 font-serif text-[26px] leading-tight font-semibold sm:text-[32px]">Rozegraj partię</h1>
    <p className="mt-0 mb-5 max-w-[70ch] text-[13px] leading-relaxed text-text-2">
      Zwykła partia w Hanamikoji z ukrytymi kartami. Po zakończeniu log zapisze się automatycznie i będzie go można
      pobrać oraz otworzyć w Reviewerze.
    </p>
  </>
);

const SetupFields = ({
  bots,
  botName,
  first,
  onBotChange,
  onFirstChange,
}: {
  bots: PlayBotOption[];
  botName: string;
  first: number;
  onBotChange: (value: string) => void;
  onFirstChange: (value: number) => void;
}) => (
  <div className="mb-5 grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-5 max-sm:grid-cols-1 max-sm:gap-4">
    <BotField botName={botName} bots={bots} onBotChange={onBotChange} />
    <FirstPlayerField first={first} onChange={onFirstChange} />
  </div>
);

const FormErrorLine = ({ error }: { error: string }) =>
  error === "" ? null : (
    <p className="mb-3 rounded-lg bg-danger-soft px-3 py-2 text-[13px] leading-snug text-ink-red" role="alert">
      {error}
    </p>
  );

interface PlaySetupProps {
  bots: PlayBotOption[];
  botName: string;
  first: number;
  busy: boolean;
  error: string;
  onBotChange: (value: string) => void;
  onFirstChange: (value: number) => void;
  onStart: () => void;
}

export const PlaySetup = ({
  bots,
  botName,
  first,
  busy,
  error,
  onBotChange,
  onFirstChange,
  onStart,
}: PlaySetupProps) => (
  <div className="mx-auto max-w-[1460px] px-5 pt-4 pb-10">
    <div className="[zoom:1] lg:[zoom:1.2] xl:[zoom:1.5] 2xl:[zoom:1.7]">
      <section className="rounded-2xl border border-line bg-surface p-6 shadow-card sm:p-7">
        <SetupHeading />
        <SetupFields
          bots={bots}
          botName={botName}
          first={first}
          onBotChange={onBotChange}
          onFirstChange={onFirstChange}
        />
        <FormErrorLine error={error} />
        <Button className="w-full" disabled={botName === "" || busy} onClick={onStart}>
          {busy ? "Uruchamiam bota…" : "Rozpocznij grę"}
        </Button>
      </section>
    </div>
  </div>
);
