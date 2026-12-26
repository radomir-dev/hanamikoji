import { DrawPrompt, OfferPrompt, RevealPrompt } from "./PromptChoice.jsx";
import { EndPrompt } from "./PromptEnd.jsx";
import { HumanActionPrompt } from "./PromptHuman.jsx";

function BusyPrompt({ text }) {
  return (
    <section className="prompt busy">
      <span className="spinner" aria-hidden="true" />
      <p>{text || "Bot myśli…"}</p>
    </section>
  );
}

function BotActionPrompt({ session, handlers }) {
  return (
    <>
      <h2>Bot gotowy do policzenia ruchu</h2>
      <p className="prompt-lead">Dobrana karta jest już w ręce bota. Zatwierdź, aby bot policzył swoją akcję.</p>
      <div className="prompt-actions">
        <button type="button" className="ghost" disabled={!session.can_undo} onClick={handlers.onUndo}>
          Cofnij
        </button>
        <button type="button" className="primary" onClick={handlers.onCalculateBot}>
          Policz ruch bota
        </button>
      </div>
    </>
  );
}

function NewRoundPrompt() {
  return (
    <>
      <h2>Nowa runda</h2>
      <p className="prompt-lead">Wybierz rękę bota, aby kontynuować.</p>
    </>
  );
}

const PHASE_VIEWS = {
  bot_draw: { extraClass: " draw-prompt", View: DrawPrompt },
  bot_action: { extraClass: "", View: BotActionPrompt },
  human_action: { extraClass: " action-prompt", View: HumanActionPrompt },
  human_choice: { extraClass: "", View: OfferPrompt },
  reveal_secret: { extraClass: "", View: RevealPrompt },
  game_over: { extraClass: " end-prompt", View: EndPrompt },
  error: { extraClass: " end-prompt", View: EndPrompt },
};

function promptBody(session, ui, handlers) {
  const entry = PHASE_VIEWS[session.phase];
  if (!entry) {
    return { content: <NewRoundPrompt />, extraClass: "" };
  }
  const { View } = entry;
  return { content: <View session={session} ui={ui} handlers={handlers} />, extraClass: entry.extraClass };
}

export function Prompt({ session, ui, handlers }) {
  if (ui.busy) {
    return <BusyPrompt text={ui.busyText} />;
  }
  const { content, extraClass } = promptBody(session, ui, handlers);
  return (
    <section className={`prompt${extraClass}`}>
      {session.notice ? (
        <p className="prompt-notice" role="status">
          {session.notice}
        </p>
      ) : null}
      {content}
      {ui.actionError ? (
        <p className="form-error" role="alert">
          {ui.actionError}
        </p>
      ) : null}
    </section>
  );
}
