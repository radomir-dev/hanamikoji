import { seatPersona } from "@/components/game-table/mobile-seat.tsx";
import type { TableSeat } from "@/components/game-table/types.ts";
import { PersonaAvatar } from "@/components/persona.tsx";
import { useT } from "@/lib/i18n/use-t.ts";
import type { Translate } from "@/lib/i18n/use-t.ts";

import { ACTIONS } from "../components/cards.tsx";
import type { PlaySnapshot } from "./types.ts";

const IdentityText = ({ label, score, geishas }: { label: string; score: number; geishas: number }) => {
  const t = useT();
  return (
    <div className="flex min-w-0 items-center gap-1.5 md:gap-2">
      <span className="truncate text-[10px] font-bold tracking-[0.08em] uppercase">{label}</span>
      <strong className="font-serif text-xl leading-none">{score}</strong>
      <span className="text-[10px] text-text-2">{t("game.table.pts")}</span>
      <em className="text-[11px] whitespace-nowrap text-text-2 not-italic">
        {t("game.table.geishas", { count: geishas })}
      </em>
    </div>
  );
};

export const BotIdentity = ({ top }: { top: TableSeat }) => {
  const persona = seatPersona(top);
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      {persona === undefined ? null : <PersonaAvatar persona={persona} className="size-5 shrink-0" />}
      <IdentityText label={top.name} score={top.score} geishas={top.geishas} />
    </div>
  );
};

export const HumanIdentity = ({ snapshot }: { snapshot: PlaySnapshot }) => {
  const t = useT();
  const label = snapshot.mode === "bots" ? (snapshot.opponent?.name ?? "") : t("common.you");
  return <IdentityText label={label} score={snapshot.score.human} geishas={snapshot.geishas.human} />;
};

export const BotPilesLine = ({ snapshot }: { snapshot: PlaySnapshot }) => {
  const t = useT();
  const secretUsed = snapshot.used.bot.includes("secret");
  const discards = snapshot.used.bot.includes("trade_off") ? 2 : 0;
  const discardText = discards === 0 ? "—" : `${discards}`;
  return (
    <div className="flex items-center justify-center gap-2 text-[10px] text-text-2 md:text-[11px]">
      <span>
        {t("game.table.hand")}: {snapshot.hand_counts.bot}
      </span>
      <span>
        {t("game.table.secret")}: {secretUsed ? "✓" : "—"}
      </span>
      <span>
        {t("game.table.discards")}: {discardText}
      </span>
    </div>
  );
};

const offerSecondary = (kind: "gift" | "competition", pickable: boolean, t: Translate): string => {
  if (!pickable) {
    return t("play.busy");
  }
  if (kind === "gift") {
    return t("play.offer.pickCard");
  }
  return t("play.offer.pickGroup");
};

export const OfferHeading = ({ snapshot }: { snapshot: PlaySnapshot }) => {
  const t = useT();
  const offer = snapshot.pending;
  if (offer === null) {
    return <BotPilesLine snapshot={snapshot} />;
  }
  const kind = offer.kind === "gift" ? "gift" : "competition";
  const secondary = offerSecondary(kind, snapshot.phase === "human_choice", t);
  return (
    <div className="flex items-baseline gap-1 text-[11px] leading-none">
      <strong className="font-bold text-primary">{t(ACTIONS[kind].labelKey)}</strong>
      <span className="text-text-2">— {secondary}</span>
    </div>
  );
};
