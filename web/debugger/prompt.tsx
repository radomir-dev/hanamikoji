import type { ComponentType } from "react";

import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { BotDecisionPrompt } from "./prompt-bot-decision.tsx";
import { DrawPrompt, OfferPrompt, RevealPrompt } from "./prompt-choice.tsx";
import { EndPrompt } from "./prompt-end.tsx";
import { HumanActionPrompt } from "./prompt-human.tsx";
import type { Phase, PromptProps } from "./types.ts";
import { FormError, PromptLead } from "./ui.tsx";

export const PROMPT_CLASS =
  "prompt flex min-h-[292px] flex-col gap-3 rounded-2xl border border-line border-t-[3px] border-t-primary bg-surface p-5 shadow-card [&_h2]:font-serif [&_h2]:text-xl [&_h2]:leading-tight [&_h2]:font-semibold max-md:min-h-0 max-md:flex-1 max-md:gap-2 max-md:rounded-xl max-md:p-2.5 max-md:shadow-none max-md:[--card-w:clamp(52px,min(20vw,16dvh),88px)] max-md:[&_h2]:truncate max-md:[&_h2]:text-base";

const BusyPrompt = ({ text }: { text: string }) => {
  const t = useT();
  return (
    <section className={cn(PROMPT_CLASS, "busy items-center justify-center gap-3.5 text-center text-text-2")}>
      <span
        className="size-[30px] animate-spin rounded-full border-[3px] border-raised border-t-primary"
        aria-hidden="true"
      />
      <p className="font-serif text-lg text-foreground">{text || t("common.botThinkingDots")}</p>
    </section>
  );
};

const BotThinking = () => {
  const t = useT();
  return <h2>{t("common.botThinkingDots")}</h2>;
};

const NewRoundPrompt = () => {
  const t = useT();
  return (
    <>
      <h2>{t("debugger.prompt.newRoundTitle")}</h2>
      <PromptLead>{t("debugger.prompt.newRoundLead")}</PromptLead>
    </>
  );
};

interface PhaseView {
  extraClass: string;
  View: ComponentType<PromptProps>;
}

const PHASE_VIEWS: Partial<Record<Phase, PhaseView>> = {
  bot_draw: { extraClass: "", View: DrawPrompt },
  bot_action: { extraClass: "", View: BotThinking },
  bot_decision: { extraClass: "", View: BotDecisionPrompt },
  human_action: { extraClass: "gap-2.5", View: HumanActionPrompt },
  human_choice: { extraClass: "", View: OfferPrompt },
  reveal_secret: { extraClass: "", View: RevealPrompt },
  game_over: { extraClass: "border-t-text-2", View: EndPrompt },
  error: { extraClass: "border-t-text-2", View: EndPrompt },
};

const promptBody = (session: PromptProps["session"], ui: PromptProps["ui"], handlers: PromptProps["handlers"]) => {
  const entry = PHASE_VIEWS[session.phase];
  if (!entry) {
    return { content: <NewRoundPrompt />, extraClass: "" };
  }
  const { View } = entry;
  return { content: <View session={session} ui={ui} handlers={handlers} />, extraClass: entry.extraClass };
};

export const Prompt = ({ session, ui, handlers, hiddenMobile = false }: PromptProps & { hiddenMobile?: boolean }) => {
  if (ui.busy) {
    return <BusyPrompt text={ui.busyText} />;
  }
  const { content, extraClass } = promptBody(session, ui, handlers);
  return (
    <section className={cn(PROMPT_CLASS, hiddenMobile && "max-md:hidden", extraClass)}>
      {session.notice !== null && session.notice !== "" ? (
        <output className="rounded-lg bg-accent-soft px-3 py-2 text-[12.5px] leading-snug text-foreground">
          {session.notice}
        </output>
      ) : null}
      {content}
      {ui.actionError ? <FormError message={ui.actionError} /> : null}
    </section>
  );
};
