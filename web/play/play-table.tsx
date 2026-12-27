import { TableScene } from "../components/game-table/table.tsx";
import type { PileContent, TableSeat } from "../components/game-table/types.ts";
import type { PlaySnapshot } from "./types.ts";

const cardsPile = (cards: readonly number[]): PileContent =>
  cards.length ? { kind: "cards", cards } : { kind: "empty" };

const unknownPile = (count: number): PileContent => (count > 0 ? { kind: "unknown", count } : { kind: "empty" });

const botSecret = (snapshot: PlaySnapshot): PileContent => {
  if (snapshot.revealed_secrets !== null) {
    const [card] = snapshot.revealed_secrets;
    return card === null || card === undefined ? { kind: "empty" } : { kind: "cards", cards: [card] };
  }
  return snapshot.used.bot.includes("secret") ? unknownPile(1) : { kind: "empty" };
};

const botSeat = (snapshot: PlaySnapshot): TableSeat => ({
  seat: 0,
  starter: snapshot.match_first_player === 1,
  name: snapshot.bot.name,
  score: snapshot.score.bot,
  geishas: snapshot.geishas.bot,
  used: snapshot.used.bot,
  active: snapshot.active_player === 1,
  piles: {
    secret: botSecret(snapshot),
    discards: snapshot.used.bot.includes("trade_off") ? unknownPile(2) : { kind: "empty" },
    hand: unknownPile(snapshot.hand_counts.bot),
  },
});

const humanSeat = (snapshot: PlaySnapshot): TableSeat => ({
  seat: 1,
  starter: snapshot.match_first_player === 0,
  name: "Ty",
  score: snapshot.score.human,
  geishas: snapshot.geishas.human,
  used: snapshot.used.human,
  active: snapshot.active_player === 0,
  piles: {
    secret: snapshot.secret === null ? { kind: "empty" } : { kind: "cards", cards: [snapshot.secret] },
    discards: cardsPile(snapshot.discards),
    hand: cardsPile(snapshot.hand),
  },
});

export const PlayTable = ({ snapshot }: { snapshot: PlaySnapshot }) => (
  <TableScene
    top={botSeat(snapshot)}
    bottom={humanSeat(snapshot)}
    marks={snapshot.marks}
    publicTop={snapshot.public.bot}
    publicBottom={snapshot.public.human}
  />
);
