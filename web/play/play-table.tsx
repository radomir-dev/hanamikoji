import { useAvatarParam } from "@/components/use-opponent-avatar.ts";
import { useT } from "@/lib/i18n/use-t.ts";
import type { Translate } from "@/lib/i18n/use-t.ts";

import { TableScene } from "../components/game-table/table.tsx";
import type { PileContent, TableSeat } from "../components/game-table/types.ts";
import type { PlaySnapshot } from "./types.ts";

const cardsPile = (cards: readonly number[]): PileContent =>
  cards.length ? { kind: "cards", cards } : { kind: "empty" };

const unknownPile = (count: number): PileContent => (count > 0 ? { kind: "unknown", count } : { kind: "empty" });

const hiddenSecret = (snapshot: PlaySnapshot, index: number, used: readonly string[]): PileContent => {
  if (snapshot.revealed_secrets !== null) {
    const card = snapshot.revealed_secrets[index];
    return card === null || card === undefined ? { kind: "empty" } : { kind: "cards", cards: [card] };
  }
  return used.includes("secret") ? unknownPile(1) : { kind: "empty" };
};

const hiddenDiscards = (used: readonly string[]): PileContent =>
  used.includes("trade_off") ? unknownPile(2) : { kind: "empty" };

const topSeat = (snapshot: PlaySnapshot): TableSeat => ({
  seat: 0,
  starter: snapshot.match_first_player === 1,
  name: snapshot.bot.name,
  botName: snapshot.bot.name,
  score: snapshot.score.bot,
  geishas: snapshot.geishas.bot,
  used: snapshot.used.bot,
  active: snapshot.active_player === 1,
  piles: {
    secret: hiddenSecret(snapshot, 0, snapshot.used.bot),
    discards: hiddenDiscards(snapshot.used.bot),
    hand: unknownPile(snapshot.hand_counts.bot),
  },
});

const humanPiles = (snapshot: PlaySnapshot): TableSeat["piles"] => ({
  secret: snapshot.secret === null ? { kind: "empty" } : { kind: "cards", cards: [snapshot.secret] },
  discards: cardsPile(snapshot.discards),
  hand: cardsPile(snapshot.hand),
});

const spectatorPiles = (snapshot: PlaySnapshot): TableSeat["piles"] => ({
  secret: hiddenSecret(snapshot, 1, snapshot.used.human),
  discards: hiddenDiscards(snapshot.used.human),
  hand: unknownPile(snapshot.hand_counts.human),
});

const bottomSeat = (snapshot: PlaySnapshot, avatarId: string, t: Translate): TableSeat => ({
  seat: 1,
  starter: snapshot.match_first_player === 0,
  name: snapshot.mode === "bots" ? (snapshot.opponent?.name ?? t("common.bot")) : t("common.you"),
  botName: snapshot.mode === "bots" ? snapshot.opponent?.name : undefined,
  avatarId,
  score: snapshot.score.human,
  geishas: snapshot.geishas.human,
  used: snapshot.used.human,
  active: snapshot.active_player === 0,
  piles: snapshot.mode === "bots" ? spectatorPiles(snapshot) : humanPiles(snapshot),
});

export const PlayTable = ({ snapshot }: { snapshot: PlaySnapshot }) => {
  const t = useT();
  const [avatar] = useAvatarParam();
  return (
    <TableScene
      top={topSeat(snapshot)}
      bottom={bottomSeat(snapshot, avatar, t)}
      marks={snapshot.marks}
      publicTop={snapshot.public.bot}
      publicBottom={snapshot.public.human}
    />
  );
};
