import { MAX_ROUNDS_DEFAULT } from "../engine/rules.ts";
import type { Game } from "../engine/rules.ts";
import { otherSeat, seatOf } from "../engine/types.ts";
import type { Offer, Pending, PlayerView, Seat } from "../engine/types.ts";
import type { Rng } from "./buaa-montecarlo-prng.ts";

const REMOVED_CARDS = 1;

const sortedNumbers = (cards: number[]): number[] => cards.toSorted((left, right) => left - right);

const pairForHero = <T>(hero: Seat, own: T, other: T): [T, T] => {
  const values: [T, T] = [other, other];
  values[hero] = own;
  return values;
};

const pendingFromOffer = (offer: Offer | null, hero: Seat): Pending | null => {
  if (offer === null) {
    return null;
  }
  const active = otherSeat(hero);
  if (offer.kind === "gift") {
    return { kind: "gift", cards: [...offer.cards], active };
  }
  return {
    kind: "competition",
    groups: [[...(offer.groups[0] ?? [])], [...(offer.groups[1] ?? [])]],
    active,
  };
};

interface HiddenSlots {
  oppHand: number;
  oppSecret: number;
  oppDiscards: number;
  deck: number;
}

const hiddenSlots = (view: PlayerView, hero: Seat): HiddenSlots => {
  const oppUsed = view.actions_used[otherSeat(hero)];
  const oppSecret = oppUsed.includes("secret") ? 1 : 0;
  const oppDiscards = oppUsed.includes("trade_off") ? 2 : 0;
  const deck = view.draw_pile_remaining;
  const unseenTotal = view.unseen_counts.reduce((total, count) => total + count, 0);
  const oppHand = unseenTotal - oppSecret - oppDiscards - REMOVED_CARDS - deck;
  if (oppHand < 0) {
    throw new Error(`inconsistent hidden slots: ${unseenTotal} unseen cards`);
  }
  return { oppHand, oppSecret, oppDiscards, deck };
};

const unseenPool = (view: PlayerView): number[] => {
  const pool: number[] = [];
  for (const [card, count] of view.unseen_counts.entries()) {
    for (let copy = 0; copy < count; copy += 1) {
      pool.push(card);
    }
  }
  return pool;
};

interface HiddenCards {
  oppHand: number[];
  oppSecret: number | null;
  drawPile: number[];
}

const dealHidden = (view: PlayerView, rng: Rng, slots: HiddenSlots): HiddenCards => {
  const pool = unseenPool(view);
  const expected = slots.oppHand + slots.oppSecret + slots.oppDiscards + REMOVED_CARDS + slots.deck;
  if (pool.length !== expected) {
    throw new Error("unseen pool does not match hidden slots");
  }
  rng.shuffle(pool);
  let cursor = 0;
  const oppHand = sortedNumbers(pool.slice(cursor, cursor + slots.oppHand));
  cursor += slots.oppHand;
  const oppSecret = slots.oppSecret > 0 ? (pool[cursor] ?? null) : null;
  cursor += slots.oppSecret + slots.oppDiscards + REMOVED_CARDS;
  return { oppHand, oppSecret, drawPile: pool.slice(cursor) };
};

const assignCore = (game: Game, view: PlayerView, pending: Pending | null, hero: Seat): void => {
  game.round = view.round - 1;
  game.firstPlayer = seatOf(view.first_player);
  game.marks = [...view.geisha_owner];
  game.turnsTaken = view.turns_taken;
  game.winner = null;
  game.pending = pending;
  game.waiting = pending ? { kind: "choice", seat: hero } : { kind: "action", seat: seatOf(view.active_player) };
  game.drawn = pending === null ? view.drawn_card : null;
  game.used = [new Set(view.actions_used[0]), new Set(view.actions_used[1])];
  game.history = [];
};

const assignCards = (game: Game, view: PlayerView, hero: Seat, hidden: HiddenCards): void => {
  game.hands = pairForHero(hero, sortedNumbers(view.hand), [...hidden.oppHand]);
  game.drawPile = [...hidden.drawPile];
  game.public = [[...view.public[0]], [...view.public[1]]];
  game.secrets = pairForHero<number | null>(hero, view.secret, hidden.oppSecret);
  game.discards = pairForHero(hero, sortedNumbers(view.discards), []);
  game.removed = 0;
  game.maxRounds = MAX_ROUNDS_DEFAULT;
  game.seed = 0;
};

export const sampleRootGame = (game: Game, view: PlayerView, offer: Offer | null, rng: Rng): void => {
  const hero = seatOf(view.player);
  const hidden = dealHidden(view, rng, hiddenSlots(view, hero));
  const pending = pendingFromOffer(offer, hero);
  assignCore(game, view, pending, hero);
  assignCards(game, view, hero, hidden);
};
