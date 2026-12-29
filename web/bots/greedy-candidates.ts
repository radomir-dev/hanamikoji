import type { ActionName } from "../engine/types.ts";
import type { Balance, Candidate, Context } from "./greedy-eval.ts";
import { addCards, evaluate, handScore, indexCombinations, removePositions } from "./greedy-eval.ts";

const secretCandidates = (context: Context): Candidate[] => {
  const { view, player, mine, theirs, keep } = context;
  const { hand } = view;
  const cards = [...new Set(hand)].toSorted((a, b) => a - b);
  const result: Candidate[] = [];
  for (const card of cards) {
    const remaining = [...hand];
    remaining.splice(remaining.indexOf(card), 1);
    const balance: Balance = { mine, theirs, secret: card };
    const score = evaluate(view, player, balance) + handScore(remaining, keep);
    result.push({ score, action: { action: "secret", card } });
  }
  return result;
};

const tradeOffCandidates = (context: Context): Candidate[] => {
  const { view, player, mine, theirs, keep } = context;
  const { hand } = view;
  const result: Candidate[] = [];
  for (const positions of indexCombinations(hand.length, 2)) {
    const [first = 0, second = 0] = positions;
    const remaining = removePositions(hand, positions);
    const cards = [hand[first] ?? 0, hand[second] ?? 0];
    const balance: Balance = { mine, theirs, secret: view.secret };
    const score = evaluate(view, player, balance) + handScore(remaining, keep);
    result.push({ score, action: { action: "trade_off", cards } });
  }
  return result;
};

const giftChoice = (context: Context, offered: readonly number[]): number => {
  const { view, player, mine, theirs } = context;
  let chosen = 0;
  let best: number | null = null;
  for (const [index, card] of offered.entries()) {
    const balance: Balance = { mine: addCards(theirs, [card]), theirs: mine, secret: null };
    const oppEval = evaluate(view, 1 - player, balance);
    if (best === null || oppEval > best) {
      best = oppEval;
      chosen = index;
    }
  }
  return chosen;
};

const giftCandidate = (context: Context, indices: readonly number[]): Candidate => {
  const { view, player, mine, theirs, keep } = context;
  const { hand } = view;
  const offered = indices.map((index) => hand[index] ?? 0);
  const chosen = giftChoice(context, offered);
  const ours = offered.filter((_, index) => index !== chosen);
  const picked = offered[chosen] ?? 0;
  const remaining = removePositions(hand, indices);
  const balance: Balance = {
    mine: addCards(mine, ours),
    theirs: addCards(theirs, [picked]),
    secret: view.secret,
  };
  const score = evaluate(view, player, balance) + handScore(remaining, keep);
  return { score, action: { action: "gift", cards: offered } };
};

const giftCandidates = (context: Context): Candidate[] =>
  indexCombinations(context.view.hand.length, 3).map((indices) => giftCandidate(context, indices));

const competitionGroups = (cards: readonly number[], split: number): [number[], number[]] => {
  const [a = 0, b = 0, c = 0, d = 0] = cards;
  if (split === 0) {
    return [
      [a, b],
      [c, d],
    ];
  }
  if (split === 1) {
    return [
      [a, c],
      [b, d],
    ];
  }
  return [
    [a, d],
    [b, c],
  ];
};

const competitionCandidate = (
  context: Context,
  cards: readonly number[],
  remaining: readonly number[],
  split: number
): Candidate => {
  const { view, player, mine, theirs, keep } = context;
  const groups = competitionGroups(cards, split);
  const opp = 1 - player;
  const first = evaluate(view, opp, { mine: addCards(theirs, groups[0]), theirs: mine, secret: null });
  const second = evaluate(view, opp, { mine: addCards(theirs, groups[1]), theirs: mine, secret: null });
  const chosen = second >= first ? 1 : 0;
  const balance: Balance = {
    mine: addCards(mine, groups[1 - chosen] ?? []),
    theirs: addCards(theirs, groups[chosen] ?? []),
    secret: view.secret,
  };
  const score = evaluate(view, player, balance) + handScore(remaining, keep);
  return { score, action: { action: "competition", groups } };
};

const competitionCandidates = (context: Context): Candidate[] => {
  const { view } = context;
  const { hand } = view;
  const result: Candidate[] = [];
  for (const indices of indexCombinations(hand.length, 4)) {
    const cards = indices.map((index) => hand[index] ?? 0);
    const remaining = removePositions(hand, indices);
    for (let split = 0; split < 3; split += 1) {
      result.push(competitionCandidate(context, cards, remaining, split));
    }
  }
  return result;
};

export const builders: Record<ActionName, (context: Context) => Candidate[]> = {
  secret: secretCandidates,
  trade_off: tradeOffCandidates,
  gift: giftCandidates,
  competition: competitionCandidates,
};
