import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { scoreLine } from "./play-prompts.tsx";
import type { PlaySnapshot } from "./types.ts";

interface ActionBarProps {
  count: number;
  needs: number;
  actionName: string;
  ready: boolean;
  error: string;
  onClear: () => void;
  onSubmit: () => void;
}

const ActionCount = ({ count, needs, error }: { count: number; needs: number; error: string }) => {
  const t = useT();
  if (error !== "") {
    return <span className="min-w-0 truncate text-[11px] text-ink-red">{error}</span>;
  }
  return (
    <span className="min-w-0 truncate text-[11px] text-text-2">
      <span className="max-md:hidden">{t("play.action.count", { count, needs })}</span>
      <span className="hidden max-md:inline">
        {count}/{needs}
      </span>
    </span>
  );
};

export const ActionBar = ({ count, needs, actionName, ready, error, onClear, onSubmit }: ActionBarProps) => {
  const t = useT();
  return (
    <div className="flex min-h-9 items-center justify-between gap-2 max-md:min-h-8">
      <ActionCount count={count} needs={needs} error={error} />
      <div className="flex shrink-0 items-center gap-1.5">
        <Button
          variant="outline"
          className="max-md:h-8 max-md:px-2 max-md:text-xs"
          disabled={count === 0}
          onClick={onClear}
        >
          {t("common.clear")}
        </Button>
        <Button className="max-md:h-8 max-md:px-2.5 max-md:text-xs" disabled={!ready} onClick={onSubmit}>
          {t("common.execute", { action: actionName })}
        </Button>
      </div>
    </div>
  );
};

const RoundBar = ({ snapshot, onNextRound }: { snapshot: PlaySnapshot; onNextRound: () => void }) => {
  const t = useT();
  return (
    <div className="flex min-h-9 items-center justify-between gap-2 max-md:min-h-8">
      <span className="min-w-0 truncate text-[11px] text-text-2">
        {t("play.round.end", { round: snapshot.round })} · {scoreLine(snapshot, t)}
      </span>
      <Button className="shrink-0 max-md:h-8 max-md:px-2.5 max-md:text-xs" onClick={onNextRound}>
        {t("play.round.next")}
      </Button>
    </div>
  );
};

const StatusBar = ({ text, error }: { text: string; error: string }) => (
  <div
    className={cn(
      "flex min-h-9 items-center truncate text-[11px] max-md:min-h-8",
      error === "" ? "text-text-2" : "text-ink-red"
    )}
  >
    {error === "" ? text : error}
  </div>
);

interface PhaseBarProps {
  snapshot: PlaySnapshot;
  actionError: string;
  onNextRound: () => void;
}

export const PhaseBar = ({ snapshot, actionError, onNextRound }: PhaseBarProps) => {
  const t = useT();
  if (snapshot.phase === "round_end") {
    return <RoundBar snapshot={snapshot} onNextRound={onNextRound} />;
  }
  if (snapshot.phase === "human_choice") {
    return <StatusBar text={t("play.status.human_choice")} error={actionError} />;
  }
  if (snapshot.phase === "bot_turn") {
    return <StatusBar text={t("play.busy")} error={actionError} />;
  }
  return null;
};
