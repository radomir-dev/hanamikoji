import { AvatarField } from "@/components/avatar-field.tsx";
import { Button } from "@/components/ui/button";
import { Versus } from "@/components/versus.tsx";

import { BotField, ModeField } from "./play-setup-fields.tsx";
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
  </>
);

const OpponentSide = (props: PlaySetupProps) =>
  props.mode === "bots" ? (
    <BotField label="Bot" botName={props.opponentName} bots={props.bots} onBotChange={props.onOpponentChange} />
  ) : (
    <AvatarField label="Ty" botName={props.botName} />
  );

const SetupFields = (props: PlaySetupProps) => (
  <div className="mb-5 flex flex-col gap-5">
    <ModeField mode={props.mode} onChange={props.onModeChange} />
    <Versus
      left={<OpponentSide {...props} />}
      right={<BotField label="Bot" botName={props.botName} bots={props.bots} onBotChange={props.onBotChange} />}
      first={props.first}
      onFirstChange={props.onFirstChange}
    />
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
