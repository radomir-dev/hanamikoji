import { otherSeat } from "../engine/types.ts";
import type { Seat } from "../engine/types.ts";
import {
  addCardInto,
  addCardsInto,
  countCards,
  copyRow,
  emptyCounts,
  removeCardsFrom,
  sameMultiset,
} from "./buaa-montecarlo-counts.ts";
import { moveCards, moveKind } from "./buaa-montecarlo-moves.ts";
import { Rng } from "./buaa-montecarlo-prng.ts";
import type { BotState, CompetitionPending, GiftPending, PendingOffer, World } from "./buaa-montecarlo-types.ts";

const REMOVED_CARDS = 1;

export const clonePending = (pending: PendingOffer | null): PendingOffer | null => {
  if (!pending) {
    return null;
  }
  if (pending.kind === "gift") {
    return { kind: "gift", actor: pending.actor, cards: [...pending.cards] };
  }
  const left = [...(pending.groups[0] ?? [])];
  const right = [...(pending.groups[1] ?? [])];
  return { kind: "competition", actor: pending.actor, groups: [left, right] };
};

const expandUnseen = (unseen: readonly number[]): number[] => {
  const pool: number[] = [];
  for (let card = 0; card < unseen.length; card += 1) {
    for (let count = 0; count < (unseen[card] ?? 0); count += 1) {
      pool.push(card);
    }
  }
  return pool;
};

interface DealtHidden {
  oppHand: number[];
  oppSecret: number[];
  deck: number[];
}

const dealHidden = (state: BotState, pool: number[]): DealtHidden => {
  let cursor = 0;
  const oppHand = countCards(pool.slice(cursor, cursor + state.oppHandSize));
  cursor += state.oppHandSize;
  const oppSecret = pool.slice(cursor, cursor + state.oppSecretUnknown);
  cursor += state.oppSecretUnknown + state.oppDiscardUnknown + REMOVED_CARDS;
  return { oppHand, oppSecret, deck: pool.slice(cursor) };
};

const initialHands = (state: BotState, oppHand: readonly number[]): [number[], number[]] => {
  const hands: [number[], number[]] = [emptyCounts(), emptyCounts()];
  hands[state.me] = [...state.myHand];
  hands[state.opp] = [...oppHand];
  return hands;
};

const initialRegions = (state: BotState, oppSecret: readonly number[]): [number[], number[]] => {
  const myRegion = copyRow(state.myPublic);
  if (state.mySecret !== null) {
    addCardInto(myRegion, state.mySecret);
  }
  const oppRegion = copyRow(state.oppPublic);
  addCardsInto(oppRegion, oppSecret);
  const regions: [number[], number[]] = [emptyCounts(), emptyCounts()];
  regions[state.me] = myRegion;
  regions[state.opp] = oppRegion;
  return regions;
};

export const sampleWorld = (state: BotState, seed: bigint): World => {
  const pool = expandUnseen(state.unseen);
  new Rng(seed).shuffle(pool);
  const dealt = dealHidden(state, pool);
  return {
    marks: [...state.marks],
    hands: initialHands(state, dealt.oppHand),
    regions: initialRegions(state, dealt.oppSecret),
    used: [[...state.used[0]], [...state.used[1]]],
    pending: clonePending(state.pending),
    active: state.me,
    needsDraw: false,
    deck: dealt.deck,
  };
};

export const cloneWorld = (world: World): World => ({
  marks: [...world.marks],
  hands: [[...world.hands[0]], [...world.hands[1]]],
  regions: [[...world.regions[0]], [...world.regions[1]]],
  used: [[...world.used[0]], [...world.used[1]]],
  pending: clonePending(world.pending),
  active: world.active,
  needsDraw: world.needsDraw,
  deck: [...world.deck],
});

const splitGroups = (cards: readonly number[]): [number[], number[]] => [
  [cards[0] ?? 0, cards[1] ?? 0],
  [cards[2] ?? 0, cards[3] ?? 0],
];

const passTurn = (world: World, actor: Seat): void => {
  world.active = otherSeat(actor);
  world.needsDraw = true;
};

const offerFromAction = (actor: Seat, kind: number, cards: readonly number[]): PendingOffer => {
  if (kind === 2) {
    return { kind: "gift", actor, cards: [...cards] };
  }
  return { kind: "competition", actor, groups: splitGroups(cards) };
};

const startOffer = (world: World, actor: Seat, kind: number, cards: readonly number[]): void => {
  world.pending = offerFromAction(actor, kind, cards);
  world.active = otherSeat(actor);
  world.needsDraw = false;
};

export const applyNormal = (world: World, actor: Seat, code: number): void => {
  const kind = moveKind(code);
  const cards = moveCards(code);
  removeCardsFrom(world.hands[actor], cards);
  world.used[actor][kind] = true;
  if (kind === 0) {
    addCardsInto(world.regions[actor], cards);
    passTurn(world, actor);
    return;
  }
  if (kind === 1) {
    passTurn(world, actor);
    return;
  }
  startOffer(world, actor, kind, cards);
};

const applyGiftResponse = (world: World, pending: GiftPending, chooser: Seat, chosen: readonly number[]): void => {
  const picked = chosen[0] ?? 0;
  addCardInto(world.regions[chooser], picked);
  const remaining = [...pending.cards];
  const index = remaining.indexOf(picked);
  if (index !== -1) {
    remaining.splice(index, 1);
  }
  addCardsInto(world.regions[pending.actor], remaining);
};

const applyCompetitionResponse = (
  world: World,
  pending: CompetitionPending,
  chooser: Seat,
  chosen: readonly number[]
): void => {
  const chosenSorted = [...chosen].toSorted((a, b) => a - b);
  const left = pending.groups[0] ?? [];
  const pick = sameMultiset(chosenSorted, left) ? 0 : 1;
  const chosenGroup = pending.groups[pick] ?? [];
  const otherGroup = pending.groups[1 - pick] ?? [];
  addCardsInto(world.regions[chooser], chosenGroup);
  addCardsInto(world.regions[pending.actor], otherGroup);
};

export const applyResponse = (world: World, code: number): void => {
  const { pending } = world;
  if (!pending) {
    return;
  }
  const chooser = otherSeat(pending.actor);
  const chosen = moveCards(code);
  if (pending.kind === "gift") {
    applyGiftResponse(world, pending, chooser, chosen);
  } else {
    applyCompetitionResponse(world, pending, chooser, chosen);
  }
  world.pending = null;
  world.active = chooser;
  world.needsDraw = true;
};
