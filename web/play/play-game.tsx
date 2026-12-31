import { cn } from "@/lib/utils";

import { PlayHumanTable } from "./play-human-table.tsx";
import { PlayLog } from "./play-log.tsx";
import { PlayTable } from "./play-table.tsx";
import { PlayTopbar } from "./play-topbar.tsx";
import type { PlaySnapshot } from "./types.ts";

const boardClass = (isBots: boolean): string =>
  cn(
    "gap-5 short:gap-1",
    isBots
      ? "flex flex-col max-md:min-h-0 max-md:flex-1"
      : "grid grid-cols-[minmax(0,1fr)_340px] items-start max-[1120px]:grid-cols-1 max-md:flex max-md:min-h-0 max-md:flex-1 max-md:flex-col max-md:items-stretch max-md:gap-1.5 short:flex short:min-h-0 short:flex-1 short:flex-col short:items-stretch short:gap-1"
  );

interface PlayBoardProps {
  snapshot: PlaySnapshot;
  actionError: string;
  revealed: boolean;
  onAction: (action: unknown) => void;
  onChoice: (choice: number) => void;
  onNewGame: () => void;
}

const PlayBoard = ({ snapshot, actionError, revealed, onAction, onChoice, onNewGame }: PlayBoardProps) => {
  const isBots = snapshot.mode === "bots";
  return (
    <div className={boardClass(isBots)}>
      <main className="flex min-w-0 flex-col gap-4 max-md:min-h-0 max-md:flex-1 max-md:gap-1.5 short:min-h-0 short:flex-1 short:gap-1">
        {isBots ? (
          <PlayTable snapshot={snapshot} revealed={revealed} />
        ) : (
          <PlayHumanTable
            snapshot={snapshot}
            actionError={actionError}
            onAction={onAction}
            onChoice={onChoice}
            onNewGame={onNewGame}
          />
        )}
        {isBots ? <PlayLog snapshot={snapshot} revealed={revealed} variant="inline" /> : null}
        {isBots ? null : (
          <div className="hidden min-h-0 flex-1 flex-col max-md:flex max-md:justify-end short:flex short:flex-none short:justify-end">
            <PlayLog snapshot={snapshot} revealed={revealed} variant="inline" />
          </div>
        )}
      </main>
      {isBots ? null : <PlayLog snapshot={snapshot} revealed={revealed} />}
    </div>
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
  onNewGame: () => void;
}

export const PlayGame = ({
  snapshot,
  busy,
  actionError,
  revealed,
  onToggleReveal,
  onAction,
  onChoice,
  onNewGame,
}: PlayGameProps) => (
  <div className="relative mx-auto w-full max-w-[1460px] px-5 pt-4 pb-10 max-md:flex max-md:h-full max-md:min-h-0 max-md:max-w-none max-md:flex-col max-md:px-1 max-md:pt-1 max-md:pb-1 short:flex short:h-full short:min-h-0 short:max-w-none short:flex-col short:px-1 short:pt-1 short:pb-1">
    <PlayTopbar
      snapshot={snapshot}
      busy={busy}
      onNewGame={onNewGame}
      revealed={revealed}
      onToggleReveal={onToggleReveal}
    />
    <PlayBoard
      snapshot={snapshot}
      actionError={actionError}
      revealed={revealed}
      onAction={onAction}
      onChoice={onChoice}
      onNewGame={onNewGame}
    />
  </div>
);
