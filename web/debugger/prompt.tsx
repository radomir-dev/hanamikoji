import type { ComponentType } from "react";

import { Button } from "@/components/ui/button";

import { BotDecisionPrompt } from "./prompt-bot-decision.tsx";
import { DrawPrompt, OfferPrompt, RevealPrompt } from "./prompt-choice.tsx";
import { EndPrompt } from "./prompt-end.tsx";
import { HumanActionPrompt } from "./prompt-human.tsx";
import type { Phase, PromptBodyProps, PromptProps } from "./types.ts";

const BusyPrompt = ({ text }: { text: string }) => (
  <section className="prompt busy">
    <span className="spinner" aria-hidden="true" />
    <p>{text || "Bot myśli…"}</p>
  </section>
);

const BotActionPrompt = ({ session, handlers }: PromptBodyProps) => (
  <>
    <h2>Bot gotowy do policzenia ruchu</h2>
    <p className="prompt-lead">Dobrana karta jest już w ręce bota. Zatwierdź, aby bot policzył swoją akcję.</p>
    <div className="prompt-actions">
      <Button variant="outline" disabled={!session.can_undo} onClick={handlers.handleUndo}>
        Cofnij
      </Button>
      <Button onClick={handlers.handleCalculateBot}>Policz ruch bota</Button>
    </div>
  </>
);

const NewRoundPrompt = () => (
  <>
    <h2>Nowa runda</h2>
    <p className="prompt-lead">Wybierz rękę bota, aby kontynuować.</p>
  </>
);

interface PhaseView {
  extraClass: string;
  View: ComponentType<PromptProps>;
}

const PHASE_VIEWS: Partial<Record<Phase, PhaseView>> = {
  bot_draw: { extraClass: " draw-prompt", View: DrawPrompt },
  bot_action: { extraClass: "", View: BotActionPrompt },
  bot_decision: { extraClass: "", View: BotDecisionPrompt },
  human_action: { extraClass: " action-prompt", View: HumanActionPrompt },
  human_choice: { extraClass: "", View: OfferPrompt },
  reveal_secret: { extraClass: "", View: RevealPrompt },
  game_over: { extraClass: " end-prompt", View: EndPrompt },
  error: { extraClass: " end-prompt", View: EndPrompt },
};

const promptBody = (session: PromptProps["session"], ui: PromptProps["ui"], handlers: PromptProps["handlers"]) => {
  const entry = PHASE_VIEWS[session.phase];
  if (!entry) {
    return { content: <NewRoundPrompt />, extraClass: "" };
  }
  const { View } = entry;
  return { content: <View session={session} ui={ui} handlers={handlers} />, extraClass: entry.extraClass };
};

export const Prompt = ({ session, ui, handlers }: PromptProps) => {
  if (ui.busy) {
    return <BusyPrompt text={ui.busyText} />;
  }
  const { content, extraClass } = promptBody(session, ui, handlers);
  return (
    <section className={`prompt${extraClass}`}>
      {session.notice !== null && session.notice !== "" ? (
        <output className="prompt-notice">{session.notice}</output>
      ) : null}
      {content}
      {ui.actionError ? (
        <p className="form-error" role="alert">
          {ui.actionError}
        </p>
      ) : null}
    </section>
  );
};
