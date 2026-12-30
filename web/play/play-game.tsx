import { useT } from "@/lib/i18n/use-t.ts";
import type { Translate } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { PlayActionPrompt } from "./play-action.tsx";
import { PlayEndPrompt } from "./play-end.tsx";
import { PlayLog } from "./play-log.tsx";
import { PlayOfferPrompt, RoundEndPrompt } from "./play-prompts.tsx";
import { PlayTable } from "./play-table.tsx";
import { PlayTopbar } from "./play-topbar.tsx";
import type { PlaySnapshot } from "./types.ts";

const PROMPT_CLASS =
  "prompt flex min-h-[292px] flex-col gap-3 rounded-2xl border border-line border-t-[3px] border-t-primary bg-surface p-5 shadow-card max-md:min-h-0 max-md:flex-1 max-md:gap-2 max-md:rounded-xl max-md:p-2.5 max-md:shadow-none max-md:[&_h2]:text-base";

const busyLabel = (snapshot: PlaySnapshot, t: Translate): string => {
  if (snapshot.mode !== "bots") {
    return t("play.busy");
  }
  const active = snapshot.active_player === 1 ? snapshot.bot.name : snapshot.opponent?.name;
  return t("play.busyNamed", { name: active ?? t("common.bot") });
};

const BusyPrompt = ({ snapshot }: { snapshot: PlaySnapshot }) => {
  const t = useT();
  return (
    <section className={cn(PROMPT_CLASS, "items-center justify-center gap-3.5 text-center text-text-2")}>
      <span
        className="size-[30px] animate-spin rounded-full border-[3px] border-raised border-t-primary"
        aria-hidden="true"
      />
      <p className="font-serif text-lg text-foreground">{busyLabel(snapshot, t)}</p>
    </section>
  );
};

interface PromptHandlers {
  handleAction: (action: unknown) => void;
  handleChoice: (choice: number) => void;
  handleNextRound: () => void;
  handleNewGame: () => void;
}

const PromptBody = ({ snapshot, handlers }: { snapshot: PlaySnapshot; handlers: PromptHandlers }) => {
  if (snapshot.phase === "human_action") {
    return (
      <PlayActionPrompt
        key={`${snapshot.round}-${snapshot.turns_taken}-${snapshot.active_player}`}
        snapshot={snapshot}
        onSubmit={handlers.handleAction}
      />
    );
  }
  if (snapshot.phase === "human_choice") {
    return <PlayOfferPrompt snapshot={snapshot} onPick={handlers.handleChoice} />;
  }
  if (snapshot.phase === "round_end") {
    return <RoundEndPrompt snapshot={snapshot} onNext={handlers.handleNextRound} />;
  }
  if (snapshot.phase === "bot_turn") {
    return null;
  }
  return <PlayEndPrompt snapshot={snapshot} onNewGame={handlers.handleNewGame} />;
};

const isBotsTurn = (snapshot: PlaySnapshot): boolean => snapshot.phase === "bot_turn";

const PromptPanel = ({
  snapshot,
  busy,
  actionError,
  handlers,
}: {
  snapshot: PlaySnapshot;
  busy: boolean;
  actionError: string;
  handlers: PromptHandlers;
}) => {
  if (busy || (isBotsTurn(snapshot) && actionError === "")) {
    return <BusyPrompt snapshot={snapshot} />;
  }
  const errorClass = "rounded-lg bg-danger-soft px-3 py-2 text-[13px] leading-snug text-ink-red";
  return (
    <section className={PROMPT_CLASS}>
      {actionError === "" ? null : (
        <p className={errorClass} role="alert">
          {actionError}
        </p>
      )}
      <PromptBody snapshot={snapshot} handlers={handlers} />
    </section>
  );
};

interface PlayGameProps {
  snapshot: PlaySnapshot;
  busy: boolean;
  actionError: string;
  revealed: boolean;
  onToggleReveal: () => void;
  onAction: (action: unknown) => void;
  onChoice: (choice: number) => void;
  onNextRound: () => void;
  onNewGame: () => void;
}

const boardClass = (isBots: boolean): string =>
  cn(
    "gap-5",
    isBots
      ? "flex flex-col max-md:min-h-0 max-md:flex-1"
      : "grid grid-cols-[minmax(0,1fr)_340px] items-start max-[1120px]:grid-cols-1 max-md:flex max-md:min-h-0 max-md:flex-1 max-md:flex-col max-md:items-stretch max-md:gap-1.5"
  );

interface PlayBoardProps {
  snapshot: PlaySnapshot;
  busy: boolean;
  actionError: string;
  revealed: boolean;
  handlers: PromptHandlers;
}

const PlayBoard = ({ snapshot, busy, actionError, revealed, handlers }: PlayBoardProps) => {
  const isBots = snapshot.mode === "bots";
  return (
    <div className={boardClass(isBots)}>
      <main className="flex min-w-0 flex-col gap-4 max-md:min-h-0 max-md:flex-1 max-md:gap-1.5">
        <PlayTable snapshot={snapshot} revealed={revealed} />
        {isBots ? (
          <PlayLog snapshot={snapshot} revealed={revealed} variant="inline" />
        ) : (
          <PromptPanel snapshot={snapshot} busy={busy} actionError={actionError} handlers={handlers} />
        )}
      </main>
      {isBots ? null : <PlayLog snapshot={snapshot} revealed={revealed} />}
    </div>
  );
};

export const PlayGame = ({
  snapshot,
  busy,
  actionError,
  revealed,
  onToggleReveal,
  onAction,
  onChoice,
  onNextRound,
  onNewGame,
}: PlayGameProps) => {
  const handlers = {
    handleAction: onAction,
    handleChoice: onChoice,
    handleNextRound: onNextRound,
    handleNewGame: onNewGame,
  };
  return (
    <div className="relative mx-auto w-full max-w-[1460px] px-5 pt-4 pb-10 max-md:flex max-md:h-full max-md:min-h-0 max-md:max-w-none max-md:flex-col max-md:px-2 max-md:pt-2 max-md:pb-2">
      <PlayTopbar
        snapshot={snapshot}
        busy={busy}
        onNewGame={onNewGame}
        revealed={revealed}
        onToggleReveal={onToggleReveal}
      />
      <PlayBoard snapshot={snapshot} busy={busy} actionError={actionError} revealed={revealed} handlers={handlers} />
    </div>
  );
};
