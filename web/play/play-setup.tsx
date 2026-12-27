import { Button } from "@/components/ui/button";

import { BotField, FirstPlayerField, ModeField } from "./play-setup-fields.tsx";
import type { PlayBotOption, PlayMode } from "./types.ts";

interface PlaySetupProps {
  mode: PlayMode;
  bots: PlayBotOption[];
  botName: string;
  opponentName: string;
  first: number;
  busy: boolean;
  error: string;
  onModeChange: (mode: PlayMode) => void;
  onBotChange: (value: string) => void;
  onOpponentChange: (value: string) => void;
  onFirstChange: (value: number) => void;
  onStart: () => void;
}

const SetupHeading = ({ mode }: { mode: PlayMode }) => (
  <>
    <p className="mb-2 block text-[11px] font-bold tracking-[0.16em] text-primary uppercase">
      {mode === "bots" ? "Gra bot vs bot" : "Gra z botem"}
    </p>
    <h1 className="mb-4 font-serif text-[26px] leading-tight font-semibold sm:text-[32px]">Rozegraj partię</h1>
    <p className="mt-0 mb-5 max-w-[70ch] text-[13px] leading-relaxed text-text-2">
      {mode === "bots"
        ? "Zwykła partia w Hanamikoji między dwoma botami. Ruchy wykonują się automatycznie, a po zakończeniu log zapisze się i będzie można go pobrać oraz otworzyć w Reviewerze."
        : "Zwykła partia w Hanamikoji z ukrytymi kartami. Po zakończeniu log zapisze się automatycznie i będzie go można pobrać oraz otworzyć w Reviewerze."}
    </p>
  </>
);

const BotFields = (props: PlaySetupProps) => (
  <div className="flex flex-col gap-5">
    <BotField
      id="play-bot-select"
      label="Bot"
      botName={props.botName}
      bots={props.bots}
      onBotChange={props.onBotChange}
    />
    {props.mode === "bots" ? (
      <BotField
        id="play-opponent-select"
        label="Drugi bot"
        botName={props.opponentName}
        bots={props.bots}
        onBotChange={props.onOpponentChange}
      />
    ) : null}
  </div>
);

const SetupFields = (props: PlaySetupProps) => (
  <div className="mb-5 flex flex-col gap-5">
    <ModeField mode={props.mode} onChange={props.onModeChange} />
    <div className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-5 max-sm:grid-cols-1 max-sm:gap-4">
      <BotFields {...props} />
      <FirstPlayerField
        first={props.first}
        zeroLabel={props.mode === "bots" ? "Drugi bot" : "Ty"}
        oneLabel="Bot"
        onChange={props.onFirstChange}
      />
    </div>
  </div>
);

const FormErrorLine = ({ error }: { error: string }) =>
  error === "" ? null : (
    <p className="mb-3 rounded-lg bg-danger-soft px-3 py-2 text-[13px] leading-snug text-ink-red" role="alert">
      {error}
    </p>
  );

export const PlaySetup = (props: PlaySetupProps) => {
  const blocked = props.botName === "" || (props.mode === "bots" && props.opponentName === "") || props.busy;
  return (
    <div className="mx-auto max-w-[1460px] px-5 pt-4 pb-10">
      <div className="[zoom:1] lg:[zoom:1.2] xl:[zoom:1.5] 2xl:[zoom:1.7]">
        <section className="rounded-2xl border border-line bg-surface p-6 shadow-card sm:p-7">
          <SetupHeading mode={props.mode} />
          <SetupFields {...props} />
          <FormErrorLine error={props.error} />
          <Button className="w-full" disabled={blocked} onClick={props.onStart}>
            {props.busy ? "Uruchamiam…" : "Rozpocznij grę"}
          </Button>
        </section>
      </div>
    </div>
  );
};
