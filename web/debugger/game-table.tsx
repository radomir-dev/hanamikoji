import { useAvatarParam } from "@/components/use-opponent-avatar.ts";
import { useT } from "@/lib/i18n/use-t.ts";
import type { Translate } from "@/lib/i18n/use-t.ts";

import { TableScene as GameTable } from "../components/game-table/table.tsx";
import type { PileContent, TableSeat } from "../components/game-table/types.ts";
import type { Card, SessionSnapshot } from "./types.ts";

const cardsPile = (cards: readonly Card[]): PileContent =>
  cards.length ? { kind: "cards", cards } : { kind: "empty" };

const unknownPile = (count: number): PileContent => (count > 0 ? { kind: "unknown", count } : { kind: "empty" });

const secretPile = (card: Card | null, unknown: boolean): PileContent => {
  if (card !== null && card !== undefined) {
    return { kind: "cards", cards: [card] };
  }
  return unknown ? { kind: "unknown", count: 1 } : { kind: "empty" };
};

const humanDiscards = (session: SessionSnapshot): PileContent => {
  const known = cardsPile(session.discards.human);
  return known.kind === "empty" && session.unknown.trade_off > 0 ? unknownPile(session.unknown.trade_off) : known;
};

const humanSeat = (session: SessionSnapshot, avatarId: string, t: Translate): TableSeat => ({
  seat: 0,
  starter: session.match_first_player === 0,
  name: t("common.opponent"),
  avatarId,
  score: session.score[0],
  geishas: session.geishas[0],
  used: session.used.human,
  active: session.active_player === 0,
  piles: {
    secret: secretPile(session.secrets.human, session.unknown.secret),
    discards: humanDiscards(session),
    hand: unknownPile(session.hand_counts.human),
  },
});

const botSeat = (session: SessionSnapshot, t: Translate): TableSeat => ({
  seat: 1,
  starter: session.match_first_player === 1,
  name: t("common.bot"),
  botName: session.bot.name,
  score: session.score[1],
  geishas: session.geishas[1],
  used: session.used.bot,
  active: session.active_player === 1,
  piles: {
    secret: secretPile(session.secrets.bot, false),
    discards: cardsPile(session.discards.bot),
    hand: cardsPile(session.hands.bot),
  },
});

export const TableScene = ({ session }: { session: SessionSnapshot }) => {
  const t = useT();
  const [avatar] = useAvatarParam();
  return (
    <GameTable
      top={humanSeat(session, avatar, t)}
      bottom={botSeat(session, t)}
      marks={session.marks}
      publicTop={session.public.human}
      publicBottom={session.public.bot}
    />
  );
};
