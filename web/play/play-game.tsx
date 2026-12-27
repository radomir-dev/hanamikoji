import { cn } from "@/lib/utils";

import { PlayActionPrompt } from "./play-action.tsx";
import { PlayEndPrompt, PlayOfferPrompt, RoundEndPrompt } from "./play-prompts.tsx";
import { PlayTable } from "./play-table.tsx";
import { PlayTopbar } from "./play-topbar.tsx";
import type { PlaySnapshot } from "./types.ts";

const PROMPT_CLASS =
  "prompt flex min-h-[292px] flex-col gap-3 rounded-2xl border border-line border-t-[3px] border-t-primary bg-surface p-5 shadow-card";

const busyLabel = (snapshot: PlaySnapshot): string => {
  if (snapshot.mode !== "bots") {
    return "Bot myśli…";
  }
  const active = snapshot.active_player === 1 ? snapshot.bot.name : snapshot.opponent?.name;
  return `${active ?? "Bot"} myśli…`;
};

const BusyPrompt = ({ snapshot }: { snapshot: PlaySnapshot }) => (
  <section className={cn(PROMPT_CLASS, "items-center justify-center gap-3.5 text-center text-text-2")}>
    <span
      className="size-[30px] animate-spin rounded-full border-[3px] border-raised border-t-primary"
      aria-hidden="true"
    />
    <p className="font-serif text-lg text-foreground">{busyLabel(snapshot)}</p>
  </section>
);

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

const isBotsTurn = (snapshot: PlaySnapshot): boolean => snapshot.mode === "bots" && snapshot.phase === "bot_turn";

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

const startsLabel = (snapshot: PlaySnapshot): string => {
  if (snapshot.mode === "bots") {
    return snapshot.first_player === 1 ? snapshot.bot.name : (snapshot.opponent?.name ?? "Drugi bot");
  }
  return snapshot.first_player === 0 ? "Ty" : "Bot";
};

const InfoPanel = ({ snapshot }: { snapshot: PlaySnapshot }) => (
  <aside className="flex flex-col gap-4">
    <section className="rounded-2xl border border-line bg-surface p-4 shadow-card">
      <h2 className="mb-3 font-serif text-lg font-semibold">Partia</h2>
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[12.5px]">
        <dt className="text-text-2">Bot</dt>
        <dd className="m-0 font-semibold">{snapshot.bot.name}</dd>
        {snapshot.opponent === null ? null : (
          <>
            <dt className="text-text-2">Drugi bot</dt>
            <dd className="m-0 font-semibold">{snapshot.opponent.name}</dd>
          </>
        )}
        <dt className="text-text-2">Runda</dt>
        <dd className="m-0">{snapshot.round}</dd>
        <dt className="text-text-2">Zaczyna</dt>
        <dd className="m-0">{startsLabel(snapshot)}</dd>
        <dt className="text-text-2">Źródło</dt>
        <dd className="m-0">{snapshot.bot.source === "" ? "—" : snapshot.bot.source}</dd>
      </dl>
      <p className="mt-3 mb-0 text-[11.5px] leading-normal text-text-2">
        Partia toczy się na pełnych zasadach. Log gry zapisuje się automatycznie po zakończeniu i można go pobrać oraz
        otworzyć w Reviewerze.
      </p>
    </section>
  </aside>
);

interface PlayGameProps {
  snapshot: PlaySnapshot;
  busy: boolean;
  actionError: string;
  onAction: (action: unknown) => void;
  onChoice: (choice: number) => void;
  onNextRound: () => void;
  onNewGame: () => void;
}

export const PlayGame = ({
  snapshot,
  busy,
  actionError,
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
    <div className="relative mx-auto max-w-[1460px] px-5 pt-4 pb-10">
      <PlayTopbar snapshot={snapshot} busy={busy} onNewGame={onNewGame} />
      <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-5 max-[1120px]:grid-cols-1">
        <main className="flex min-w-0 flex-col gap-4">
          <PlayTable snapshot={snapshot} />
          <PromptPanel snapshot={snapshot} busy={busy} actionError={actionError} handlers={handlers} />
        </main>
        <InfoPanel snapshot={snapshot} />
      </div>
    </div>
  );
};
