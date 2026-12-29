import { CARD_COUNTS } from "../engine/cards.ts";
import { ACTION_NAMES, otherSeat, seatOf } from "../engine/types.ts";
import type { ActionName, HistoryEntry, Offer, PlayerView, Seat } from "../engine/types.ts";
import { addCardsInto, addCountsInto, countCards, copyRow, sumCounts } from "./buaa-montecarlo-counts.ts";
import type { BotState, HiddenUnknowns, PendingOffer } from "./buaa-montecarlo-types.ts";

const REMOVED_CARDS = 1;
const SECRET_UNKNOWN = 7;

const buildUsedFlags = (names: readonly ActionName[]): boolean[] => {
  const flags = [false, false, false, false];
  for (const name of names) {
    const index = ACTION_NAMES.indexOf(name);
    if (index !== -1) {
      flags[index] = true;
    }
  }
  return flags;
};

const usedFromActions = (actions: [ActionName[], ActionName[]]): [boolean[], boolean[]] => [
  buildUsedFlags(actions[0] ?? []),
  buildUsedFlags(actions[1] ?? []),
];

const pendingFromOffer = (offer: Offer, actor: Seat): PendingOffer => {
  if (offer.kind === "gift") {
    return { kind: "gift", actor, cards: [...offer.cards] };
  }
  const left = [...(offer.groups[0] ?? [])];
  const right = [...(offer.groups[1] ?? [])];
  return { kind: "competition", actor, groups: [left, right] };
};

const pendingOfferFromEntry = (entry: HistoryEntry, actor: Seat): PendingOffer | null => {
  if (entry.action === "gift") {
    const cards = (entry.cards ?? []).filter((card): card is number => card !== null);
    return { kind: "gift", actor, cards };
  }
  if (entry.action === "competition") {
    const left = [...(entry.groups?.[0] ?? [])];
    const right = [...(entry.groups?.[1] ?? [])];
    return { kind: "competition", actor, groups: [left, right] };
  }
  return null;
};

const extractPending = (view: PlayerView): PendingOffer | null => {
  const entry = view.round_history.at(-1);
  if (!entry || (entry.action !== "gift" && entry.action !== "competition")) {
    return null;
  }
  if (entry.choice !== null && entry.choice !== undefined) {
    return null;
  }
  return pendingOfferFromEntry(entry, seatOf(entry.seat));
};

const unknownFromHistory = (view: PlayerView, opp: Seat): HiddenUnknowns => {
  let secret = 0;
  let discard = 0;
  for (const entry of view.round_history) {
    if (entry.seat !== opp) {
      continue;
    }
    if (entry.action !== "secret" && entry.action !== "trade_off") {
      continue;
    }
    const unknown = (entry.cards ?? []).filter((card) => card === null).length;
    if (entry.action === "secret") {
      secret += unknown;
    } else {
      discard += unknown;
    }
  }
  return { secret, discard };
};

const pendingCards = (pending: PendingOffer | null): number[] => {
  if (!pending) {
    return [];
  }
  if (pending.kind === "gift") {
    return pending.cards;
  }
  return [...(pending.groups[0] ?? []), ...(pending.groups[1] ?? [])];
};

interface FixedParts {
  myHand: number[];
  myPublic: number[];
  oppPublic: number[];
  mySecret: number | null;
  myDiscards: number[];
  pending: PendingOffer | null;
}

const fixedCounts = (parts: FixedParts): number[] => {
  const counts = [...parts.myHand];
  addCountsInto(counts, parts.myPublic);
  addCountsInto(counts, parts.oppPublic);
  addCountsInto(counts, parts.myDiscards);
  if (parts.mySecret !== null) {
    counts[parts.mySecret] = (counts[parts.mySecret] ?? 0) + 1;
  }
  addCardsInto(counts, pendingCards(parts.pending));
  return counts;
};

const opponentHandSize = (usedFlags: readonly boolean[]): number => {
  let kinds = 0;
  let spent = 0;
  for (const [kind, used] of usedFlags.entries()) {
    if (used) {
      kinds += 1;
      spent += kind + 1;
    }
  }
  return 6 + kinds - spent;
};

const isConsistent = (
  unseen: readonly number[],
  oppHand: number,
  unknown: HiddenUnknowns,
  deckSize: number
): boolean => {
  if (oppHand < 0 || deckSize < 0 || !unseen.every((count) => count >= 0)) {
    return false;
  }
  const total = sumCounts(unseen);
  const expected = oppHand + unknown.secret + unknown.discard + REMOVED_CARDS + deckSize;
  return total === expected;
};

interface SampleProfile {
  unseen: number[];
  oppHandSize: number;
  deckSize: number;
  consistent: boolean;
}

const sampleProfile = (parts: FixedParts, unknown: HiddenUnknowns, usedFlags: readonly boolean[]): SampleProfile => {
  const fixed = fixedCounts(parts);
  const unseen = CARD_COUNTS.map((total, card) => total - (fixed[card] ?? 0));
  const oppHandSize = opponentHandSize(usedFlags);
  const deckSize = 20 - sumCounts(fixed) - unknown.secret - unknown.discard - oppHandSize;
  return { unseen, oppHandSize, deckSize, consistent: isConsistent(unseen, oppHandSize, unknown, deckSize) };
};

const marksFromOwners = (owners: readonly number[], me: Seat, opp: Seat): number[] =>
  owners.map((owner) => {
    if (owner === me) {
      return 1;
    }
    if (owner === opp) {
      return -1;
    }
    return 0;
  });

export const buildState = (view: PlayerView, offer?: Offer): BotState => {
  const me = seatOf(view.player);
  const opp = otherSeat(me);
  const used = usedFromActions(view.actions_used);
  const pending = extractPending(view) ?? (offer ? pendingFromOffer(offer, opp) : null);
  const myHand = countCards(view.hand);
  const myPublic = copyRow(view.public[me]);
  const oppPublic = copyRow(view.public[opp]);
  const myDiscards = countCards(view.discards);
  const unknown = unknownFromHistory(view, opp);
  const parts: FixedParts = { myHand, myPublic, oppPublic, mySecret: view.secret, myDiscards, pending };
  const profile = sampleProfile(parts, unknown, used[opp] ?? []);
  return {
    me,
    opp,
    used,
    pending,
    myHand,
    myPublic,
    oppPublic,
    mySecret: view.secret,
    myDiscards,
    marks: marksFromOwners(view.geisha_owner, me, opp),
    oppSecretUnknown: unknown.secret,
    oppDiscardUnknown: unknown.discard,
    ...profile,
  };
};

const listFields = (cards: readonly number[]): number[] => [cards.length, ...cards];

const pendingFields = (pending: PendingOffer | null): number[] => {
  if (!pending) {
    return [0];
  }
  if (pending.kind === "gift") {
    return [1, pending.actor, 0, ...listFields(pending.cards), 0, 0, 0];
  }
  const left = pending.groups[0] ?? [];
  const right = pending.groups[1] ?? [];
  return [1, pending.actor, 1, ...listFields([...left, ...right]), ...listFields(left), ...listFields(right), 0];
};

export const stateFields = (state: BotState): number[] => [
  ...state.myHand,
  ...state.myPublic,
  state.mySecret ?? SECRET_UNKNOWN,
  ...state.oppPublic,
  state.oppSecretUnknown,
  ...state.myDiscards,
  state.oppDiscardUnknown,
  ...state.marks.map((mark) => mark + 1),
  ...state.used.flatMap((flags) => flags.map((flag) => (flag ? 1 : 0))),
  ...pendingFields(state.pending),
];
