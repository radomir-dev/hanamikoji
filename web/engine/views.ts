import { ACTION_NAMES, GEISHA_VALUES } from "./types.ts";
import type { ActionName, HistoryEntry, Pending, PlayerView, Seat } from "./types.ts";

export interface ViewSource {
  hands: [number[], number[]];
  secrets: [number | null, number | null];
  discards: [number[], number[]];
  public: [number[], number[]];
  used: [Set<ActionName>, Set<ActionName>];
  pending: Pending | null;
  waiting: { kind: string; seat: Seat } | null;
  drawn: number | null;
  round: number;
  turnsTaken: number;
  firstPlayer: Seat;
  marks: number[];
  drawPile: number[];
  history: HistoryEntry[];
  activePlayer: () => number;
  score: (player: number) => number;
}

export const offeredCards = (pending: Pending | null): number[] => {
  if (!pending) {
    return [];
  }
  if (pending.kind === "gift") {
    return [...pending.cards];
  }
  return [...(pending.groups[0] ?? []), ...(pending.groups[1] ?? [])];
};

const decrementCard = (counts: number[], card: number): void => {
  counts[card] = (counts[card] ?? 0) - 1;
};

const unseenCounts = (game: ViewSource, player: Seat): number[] => {
  const unseen: number[] = [...GEISHA_VALUES];
  for (const card of game.hands[player]) {
    decrementCard(unseen, card);
  }
  const secret = game.secrets[player];
  if (secret !== null) {
    decrementCard(unseen, secret);
  }
  for (const card of game.discards[player]) {
    decrementCard(unseen, card);
  }
  for (const row of game.public) {
    for (const [card, count] of row.entries()) {
      unseen[card] = (unseen[card] ?? 0) - count;
    }
  }
  for (const card of offeredCards(game.pending)) {
    decrementCard(unseen, card);
  }
  return unseen;
};

const maskedCards = (entry: HistoryEntry, player: Seat): (number | null)[] => {
  if (!entry.cards) {
    return [];
  }
  const hidden = entry.seat !== player && (entry.action === "secret" || entry.action === "trade_off");
  return hidden ? entry.cards.map(() => null) : [...entry.cards];
};

const cloneEntry = (entry: HistoryEntry, player: Seat): HistoryEntry => {
  if (entry.action === "competition") {
    const { groups } = entry;
    const first = groups?.[0] ?? [];
    const second = groups?.[1] ?? [];
    const copied: [number[], number[]] = [[...first], [...second]];
    return { seat: entry.seat, action: entry.action, groups: copied, choice: entry.choice ?? null };
  }
  const cards = maskedCards(entry, player);
  if (entry.action === "gift") {
    return { seat: entry.seat, action: entry.action, cards, choice: entry.choice ?? null };
  }
  return { seat: entry.seat, action: entry.action, cards };
};

const sortedNames = (names: Set<ActionName>): ActionName[] => [...names].toSorted();

export const playerView = (game: ViewSource, player: Seat): PlayerView => {
  const active = game.activePlayer();
  const used: [ActionName[], ActionName[]] = [sortedNames(game.used[0]), sortedNames(game.used[1])];
  const drawn = game.waiting?.kind === "action" && game.waiting.seat === player ? game.drawn : null;
  const available = ACTION_NAMES.filter((name) => !game.used[player].has(name)).toSorted();
  const publicRows: [number[], number[]] = [[...game.public[0]], [...game.public[1]]];
  return {
    player,
    round: game.round + 1,
    turns_taken: game.turnsTaken,
    first_player: game.firstPlayer,
    active_player: active,
    geisha_values: [...GEISHA_VALUES],
    geisha_owner: [...game.marks],
    score: [game.score(0), game.score(1)],
    hand: [...game.hands[player]],
    drawn_card: drawn,
    secret: game.secrets[player],
    discards: game.discards[player].toSorted((a, b) => a - b),
    public: publicRows,
    actions_used: used,
    actions_available: available,
    draw_pile_remaining: game.drawPile.length,
    unseen_counts: unseenCounts(game, player),
    round_history: game.history.map((entry) => cloneEntry(entry, player)),
  };
};
