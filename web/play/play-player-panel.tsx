import { useT } from "@/lib/i18n/use-t.ts";

import { CardFace } from "../components/cards.tsx";
import { PlayPlayerControls } from "./play-player-controls.tsx";
import type { PlaySnapshot } from "./types.ts";

const SmallPile = ({ label, cards }: { label: string; cards: readonly number[] }) => (
  <div className="flex items-center gap-1">
    <span className="text-[8px] font-bold tracking-[0.05em] text-text-2 uppercase">{label}</span>
    {cards.length === 0 ? (
      <span className="text-[10px] text-text-2 opacity-65">—</span>
    ) : (
      cards.map((card, index) => <CardFace key={index} card={card} size="sm" />)
    )}
  </div>
);

const PlayerIdentity = ({ snapshot }: { snapshot: PlaySnapshot }) => {
  const t = useT();
  const discards = [...snapshot.discards].toSorted((a, b) => a - b);
  const secret = snapshot.secret === null ? [] : [snapshot.secret];
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 max-md:gap-x-2">
      <div className="flex min-w-0 items-center gap-2">
        <span className="text-[10px] font-bold tracking-[0.08em] whitespace-nowrap text-text-2 uppercase">
          {t("common.you")}
        </span>
        <strong className="font-serif text-2xl leading-none max-md:text-xl">{snapshot.score.human}</strong>
        <span className="text-[10px] text-text-2">{t("game.table.pts")}</span>
        <em className="text-[11px] whitespace-nowrap text-text-2 not-italic">
          {t("game.table.geishas", { count: snapshot.geishas.human })}
        </em>
      </div>
      <div className="ml-auto flex flex-wrap items-center gap-x-2 gap-y-1 max-md:ml-0 max-md:gap-x-1.5">
        <SmallPile label={t("game.table.secret")} cards={secret} />
        <SmallPile label={t("game.table.discards")} cards={discards} />
      </div>
    </div>
  );
};

interface PlayPlayerPanelProps {
  snapshot: PlaySnapshot;
  actionError: string;
  onAction: (action: unknown) => void;
  onNextRound: () => void;
}

export const PlayPlayerPanel = ({ snapshot, actionError, onAction, onNextRound }: PlayPlayerPanelProps) => {
  const t = useT();
  return (
    <section
      className="rounded-[15px] border border-l-4 border-line border-l-text-2 bg-surface px-3.5 py-2.5 max-md:px-2 max-md:py-1.5"
      aria-label={t("common.you")}
    >
      <PlayerIdentity snapshot={snapshot} />
      <PlayPlayerControls snapshot={snapshot} actionError={actionError} onAction={onAction} onNextRound={onNextRound} />
    </section>
  );
};
