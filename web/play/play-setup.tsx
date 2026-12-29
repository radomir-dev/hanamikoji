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
