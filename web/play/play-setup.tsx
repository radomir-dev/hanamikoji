import { AvatarField } from "@/components/avatar-field.tsx";
import { Button } from "@/components/ui/button";
import { Versus } from "@/components/versus.tsx";
import { useT } from "@/lib/i18n/use-t.ts";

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

const OpponentSide = (props: PlaySetupProps) => {
  const t = useT();
  return props.mode === "bots" ? (
    <BotField
      label={t("common.bot")}
      botName={props.opponentName}
      bots={props.bots}
      onBotChange={props.onOpponentChange}
    />
  ) : (
    <AvatarField label={t("common.you")} botName={props.botName} />
  );
};

const SetupFields = (props: PlaySetupProps) => {
  const t = useT();
  return (
    <div className="flex flex-1 flex-col gap-3 max-md:gap-2 md:flex-row md:items-stretch short:min-h-0 short:flex-row short:gap-2">
      <ModeField mode={props.mode} onChange={props.onModeChange} />
      <Versus
        top={
          <BotField label={t("common.bot")} botName={props.botName} bots={props.bots} onBotChange={props.onBotChange} />
        }
        bottom={<OpponentSide {...props} />}
        topLabel={t("common.bot")}
        bottomLabel={props.mode === "bots" ? t("common.opponent") : t("common.you")}
        topStarts={props.first === 1}
        onTopStartsChange={(topStarts) => {
          props.onFirstChange(topStarts ? 1 : 0);
        }}
      />
    </div>
  );
};

const FormErrorLine = ({ error }: { error: string }) =>
  error === "" ? null : (
    <p className="mb-3 rounded-lg bg-danger-soft px-3 py-2 text-[13px] leading-snug text-ink-red" role="alert">
      {error}
    </p>
  );

export const PlaySetup = (props: PlaySetupProps) => {
  const t = useT();
  const blocked = props.botName === "" || (props.mode === "bots" && props.opponentName === "") || props.busy;
  return (
    <div className="mx-auto max-w-[1460px] px-5 pt-4 pb-10 max-md:flex max-md:h-full max-md:min-h-0 max-md:max-w-none max-md:flex-col max-md:px-2 max-md:pt-2 max-md:pb-2 md:flex md:h-full md:min-h-0 md:flex-col md:px-4 md:pt-2 md:pb-2 short:flex short:h-full short:min-h-0 short:max-w-none short:flex-col short:px-2 short:pt-1 short:pb-1">
      <div className="[zoom:1] max-md:flex max-md:min-h-0 max-md:flex-1 max-md:flex-col lg:[zoom:1.2] xl:[zoom:1.5] 2xl:[zoom:1.7] short:flex short:min-h-0 short:flex-1 short:[zoom:1] short:flex-col">
        <section className="rounded-2xl border border-line bg-surface p-6 shadow-card max-md:flex max-md:min-h-0 max-md:flex-1 max-md:flex-col max-md:overflow-y-auto max-md:rounded-xl max-md:p-3 max-md:shadow-none sm:p-7 md:flex md:min-h-0 md:flex-1 md:flex-col md:p-4 short:flex short:min-h-0 short:flex-1 short:flex-col short:overflow-hidden short:rounded-xl short:p-2 short:shadow-none">
          <Button
            className="w-full max-md:h-11 max-md:text-sm short:h-9 short:text-sm"
            disabled={blocked}
            onClick={props.onStart}
          >
            {props.busy ? t("play.setup.starting") : t("play.setup.start")}
          </Button>
          <FormErrorLine error={props.error} />
          <div className="mt-3 max-md:mt-2 max-md:flex max-md:flex-1 max-md:flex-col md:flex md:min-h-0 md:flex-1 md:flex-col short:mt-1 short:flex short:min-h-0 short:flex-1 short:flex-col">
            <SetupFields {...props} />
          </div>
        </section>
      </div>
    </div>
  );
};
