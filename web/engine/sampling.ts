import { Random } from "./rng.ts";
import { Game, MAX_ROUNDS_DEFAULT } from "./rules.ts";
import { otherSeat, seatOf } from "./types.ts";
import type { HistoryEntry, Offer, Pending, PlayerView, Seat, Waiting } from "./types.ts";

interface HiddenSlots {
  oppHand: number;
  oppSecret: number;
  oppDiscards: number;
  removed: number;
  deck: number;
}

interface SampleParts {
  oppHand: number[];
  oppSecret: number | null;
  oppDiscards: number[];
  removed: number;
  drawPile: number[];
}

const sortedNumbers = (cards: number[]): number[] => cards.toSorted((a, b) => a - b);

const pairForHero = <T>(hero: Seat, own: T, other: T): [T, T] => {
  const values: [T, T] = [other, other];
  values[hero] = own;
  return values;
};

const hiddenSlots = (view: PlayerView, hero: Seat): HiddenSlots => {
  const opp = otherSeat(hero);
  const oppUsed = view.actions_used[opp];
  const oppSecret = oppUsed.includes("secret") ? 1 : 0;
  const oppDiscards = oppUsed.includes("trade_off") ? 2 : 0;
  const deck = view.draw_pile_remaining;
  const unseenTotal = view.unseen_counts.reduce((total, count) => total + count, 0);
  const oppHand = unseenTotal - oppSecret - oppDiscards - 1 - deck;
  if (oppHand < 0) {
    throw new Error(`inconsistent hidden slots: ${unseenTotal} unseen cards`);
  }
  return { oppHand, oppSecret, oppDiscards, removed: 1, deck };
};

const unseenPool = (view: PlayerView): number[] => {
  const pool: number[] = [];
  for (const [card, count] of view.unseen_counts.entries()) {
    for (let index = 0; index < count; index += 1) {
      pool.push(card);
    }
  }
  return pool;
};

const dealHidden = (view: PlayerView, rng: Random, slots: HiddenSlots): SampleParts => {
  const pool = unseenPool(view);
  const hiddenTotal = slots.oppHand + slots.oppSecret + slots.oppDiscards + slots.removed + slots.deck;
  if (pool.length !== hiddenTotal) {
    throw new Error("unseen pool does not match hidden slots");
  }
  rng.shuffle(pool);
  let cursor = 0;
  const oppHand = sortedNumbers(pool.slice(cursor, cursor + slots.oppHand));
  cursor += slots.oppHand;
  const oppSecret = slots.oppSecret > 0 ? (pool[cursor] ?? null) : null;
  cursor += slots.oppSecret;
  const oppDiscards = sortedNumbers(pool.slice(cursor, cursor + slots.oppDiscards));
  cursor += slots.oppDiscards;
  const removed = pool[cursor] ?? 0;
  cursor += slots.removed;
  return { oppHand, oppSecret, oppDiscards, removed, drawPile: pool.slice(cursor) };
};

const pendingFromOffer = (offer: Offer | null, hero: Seat): Pending | null => {
  if (offer === null) {
    return null;
  }
  const active = otherSeat(hero);
  if (offer.kind === "gift") {
    return { kind: "gift", cards: [...offer.cards], active };
  }
  const groups: [number[], number[]] = [[...(offer.groups[0] ?? [])], [...(offer.groups[1] ?? [])]];
  return { kind: "competition", groups, active };
};

const cloneEntry = (entry: HistoryEntry): HistoryEntry => {
  const copy: HistoryEntry = { seat: entry.seat, action: entry.action };
  if (entry.cards) {
    copy.cards = [...entry.cards];
  }
  if (entry.groups) {
    copy.groups = [[...(entry.groups[0] ?? [])], [...(entry.groups[1] ?? [])]];
  }
  if ("choice" in entry) {
    copy.choice = entry.choice ?? null;
  }
  return copy;
};

const clonePending = (pending: Pending | null): Pending | null => {
  if (!pending) {
    return null;
  }
  if (pending.kind === "gift") {
    return { kind: "gift", cards: [...pending.cards], active: pending.active };
  }
  const groups: [number[], number[]] = [[...(pending.groups[0] ?? [])], [...(pending.groups[1] ?? [])]];
  return { kind: "competition", groups, active: pending.active };
};

const waitingFor = (pending: Pending | null, hero: Seat, activePlayer: number): Waiting =>
  pending ? { kind: "choice", seat: hero } : { kind: "action", seat: seatOf(activePlayer) };

const assignState = (game: Game, view: PlayerView, pending: Pending | null, rng: Random): void => {
  const hero = seatOf(view.player);
  const waiting = waitingFor(pending, hero, view.active_player);
  game.seed = rng.getRandBits(63);
  game.maxRounds = MAX_ROUNDS_DEFAULT;
  game.rng = new Random(rng.getRandBits(63));
  game.round = view.round - 1;
  game.firstPlayer = seatOf(view.first_player);
  game.marks = [...view.geisha_owner];
  game.turnsTaken = view.turns_taken;
  game.pending = pending;
  game.waiting = waiting;
  game.drawn = waiting.kind === "action" ? view.drawn_card : null;
  game.winner = null;
  game.history = view.round_history.map(cloneEntry);
};

const assignCards = (game: Game, view: PlayerView, hero: Seat, parts: SampleParts): void => {
  game.hands = pairForHero(hero, sortedNumbers(view.hand), [...parts.oppHand]);
  game.drawPile = [...parts.drawPile];
  game.removed = parts.removed;
  game.public = [[...view.public[0]], [...view.public[1]]];
  game.secrets = pairForHero<number | null>(hero, view.secret, parts.oppSecret);
  game.discards = pairForHero(hero, sortedNumbers(view.discards), [...parts.oppDiscards]);
  game.used = [new Set(view.actions_used[0]), new Set(view.actions_used[1])];
};

export const sampleGame = (view: PlayerView, offer: Offer | null, rng: Random): Game => {
  const hero = seatOf(view.player);
  const slots = hiddenSlots(view, hero);
  const parts = dealHidden(view, rng, slots);
  const pending = pendingFromOffer(offer, hero);
  const game = new Game(0, MAX_ROUNDS_DEFAULT);
  assignState(game, view, pending, rng);
  assignCards(game, view, hero, parts);
  return game;
};

const copyCore = (copy: Game, game: Game): void => {
  copy.rng = game.rng.clone();
  copy.round = game.round;
  copy.firstPlayer = game.firstPlayer;
  copy.marks = [...game.marks];
  copy.turnsTaken = game.turnsTaken;
  copy.winner = game.winner;
  copy.waiting = game.waiting ? { ...game.waiting } : null;
  copy.pending = clonePending(game.pending);
  copy.drawn = game.drawn;
};

const copyPiles = (copy: Game, game: Game): void => {
  copy.hands = [[...game.hands[0]], [...game.hands[1]]];
  copy.drawPile = [...game.drawPile];
  copy.removed = game.removed;
  copy.public = [[...game.public[0]], [...game.public[1]]];
  copy.secrets = [game.secrets[0], game.secrets[1]];
  copy.discards = [[...game.discards[0]], [...game.discards[1]]];
  copy.used = [new Set(game.used[0]), new Set(game.used[1])];
  copy.history = game.history.map(cloneEntry);
};

export const cloneGame = (game: Game): Game => {
  const copy = new Game(game.seed, game.maxRounds);
  copyCore(copy, game);
  copyPiles(copy, game);
  return copy;
};
