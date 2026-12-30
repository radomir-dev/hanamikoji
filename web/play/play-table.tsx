import { useAvatarParam } from "@/components/use-opponent-avatar.ts";
import { useT } from "@/lib/i18n/use-t.ts";
import type { Translate } from "@/lib/i18n/use-t.ts";

import { TableScene } from "../components/game-table/table.tsx";
import type { PileContent, TableSeat } from "../components/game-table/types.ts";
import type { PlaySnapshot, PlaySpectator } from "./types.ts";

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

const secretPile = (card: number | null | undefined): PileContent =>
  card === undefined || card === null ? { kind: "empty" } : { kind: "cards", cards: [card] };

const revealedPiles = (spectator: PlaySpectator, seat: number): TableSeat["piles"] => ({
  secret: secretPile(spectator.secrets[seat]),
  discards: cardsPile(spectator.discards[seat] ?? []),
  hand: cardsPile(spectator.hands[seat] ?? []),
});

const hiddenPiles = (snapshot: PlaySnapshot, seat: number, handCount: number): TableSeat["piles"] => {
  const used = seat === 0 ? snapshot.used.bot : snapshot.used.human;
  return {
    secret: hiddenSecret(snapshot, seat, used),
    discards: hiddenDiscards(used),
    hand: unknownPile(handCount),
  };
};

const topPiles = (snapshot: PlaySnapshot, revealed: boolean): TableSeat["piles"] => {
  if (revealed && snapshot.spectator !== null) {
    return revealedPiles(snapshot.spectator, 0);
  }
  return hiddenPiles(snapshot, 0, snapshot.hand_counts.bot);
};

export const topSeat = (snapshot: PlaySnapshot, revealed: boolean): TableSeat => ({
  seat: 0,
  starter: snapshot.match_first_player === 1,
  name: snapshot.bot.name,
  botName: snapshot.bot.name,
  score: snapshot.score.bot,
  geishas: snapshot.geishas.bot,
  used: snapshot.used.bot,
  active: snapshot.active_player === 1,
  piles: topPiles(snapshot, revealed),
});

const humanPiles = (snapshot: PlaySnapshot): TableSeat["piles"] => ({
  secret: snapshot.secret === null ? { kind: "empty" } : { kind: "cards", cards: [snapshot.secret] },
  discards: cardsPile(snapshot.discards),
  hand: cardsPile(snapshot.hand),
});

const spectatorPiles = (snapshot: PlaySnapshot, revealed: boolean): TableSeat["piles"] => {
  if (revealed && snapshot.spectator !== null) {
    return revealedPiles(snapshot.spectator, 1);
  }
  return hiddenPiles(snapshot, 1, snapshot.hand_counts.human);
};

const bottomSeat = (snapshot: PlaySnapshot, avatarId: string, t: Translate, revealed: boolean): TableSeat => ({
  seat: 1,
  starter: snapshot.match_first_player === 0,
  name: snapshot.mode === "bots" ? (snapshot.opponent?.name ?? t("common.bot")) : t("common.you"),
  botName: snapshot.mode === "bots" ? snapshot.opponent?.name : undefined,
  avatarId,
  score: snapshot.score.human,
  geishas: snapshot.geishas.human,
  used: snapshot.used.human,
  active: snapshot.active_player === 0,
  piles: snapshot.mode === "bots" ? spectatorPiles(snapshot, revealed) : humanPiles(snapshot),
});

export const PlayTable = ({ snapshot, revealed }: { snapshot: PlaySnapshot; revealed: boolean }) => {
  const t = useT();
  const [avatar] = useAvatarParam();
  return (
    <TableScene
      top={topSeat(snapshot, revealed)}
      bottom={bottomSeat(snapshot, avatar, t, revealed)}
      marks={snapshot.marks}
      publicTop={snapshot.public.bot}
      publicBottom={snapshot.public.human}
      highlighted={snapshot.highlighted_geisha}
    />
  );
};
