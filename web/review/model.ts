import { translateCurrent } from "@/lib/i18n/use-t.ts";

import type {
  Mode,
  PlayerView,
  ReviewData,
  SeatProjection,
  Selection,
  Snapshot,
  Step,
  TruthSnapshot,
  ViewProjection,
} from "./types.ts";

export const OPEN_VIEW = "open";

export const namesFor = (data: ReviewData): Record<string, string> =>
  Object.fromEntries(data.players.map((player): [string, string] => [player.id, player.name]));

export const defaultMode = (step: Step): Mode =>
  (step.kind === "action" || step.kind === "response") && step.before ? "before" : "after";

const secretFor = (seat: number, own: boolean, view: PlayerView): number | "?" | null => {
  if (own) {
    return view.secret;
  }
  if (view.secrets_revealed) {
    return view.revealed_secrets?.[seat] ?? null;
  }
  if (view.opponent_hidden.secret) {
    return "?";
  }
  return null;
};

const viewSeat =
  (view: PlayerView, selectedSeat: number) =>
  (seat: number): SeatProjection => {
    const own = seat === selectedSeat;
    return {
      seenHand: own,
      hand: own ? view.hand : null,
      handCount: view.hand_counts[seat] ?? 0,
      seenDiscards: own,
      discards: own ? view.discards : [],
      hiddenDiscards: own ? 0 : view.opponent_hidden.discards,
      used: view.actions_used[seat] ?? [],
      secret: secretFor(seat, own, view),
    };
  };

const geishaCounts = (owners: number[]): [number, number] => [
  owners.filter((owner) => owner === 0).length,
  owners.filter((owner) => owner === 1).length,
];

const viewProjection = (view: PlayerView, selectedSeat: number): ViewProjection => ({
  marks: view.geisha_owner,
  score: view.score,
  geishas: geishaCounts(view.geisha_owner),
  public: view.public,
  pending: view.pending,
  handCounts: view.hand_counts,
  unseen: view.unseen_counts,
  opponentHidden: view.opponent_hidden,
  otherSeat: 1 - selectedSeat,
  activePlayer: view.active_player,
  seat: viewSeat(view, selectedSeat),
});

const viewFor = (snapshot: Snapshot, selection: Selection): PlayerView => {
  const view = snapshot.views[selection];
  if (!view) {
    throw new Error(translateCurrent("review.context.noView", { selection }));
  }
  return view;
};

const truthSeat =
  (truth: TruthSnapshot) =>
  (seat: number): SeatProjection => {
    const hand = truth.hands[seat] ?? [];
    return {
      seenHand: true,
      hand,
      handCount: hand.length,
      seenDiscards: true,
      discards: truth.discards[seat] ?? [],
      hiddenDiscards: 0,
      used: truth.used[seat] ?? [],
      secret: truth.secrets[seat] ?? null,
    };
  };

const truthProjection = (snapshot: Snapshot, data: ReviewData): ViewProjection => {
  const { truth } = snapshot;
  const heroSeat = data.players.findIndex((player) => player.id === data.hero);
  return {
    marks: truth.marks,
    score: truth.score,
    geishas: truth.geishas,
    public: truth.public,
    pending: truth.pending,
    handCounts: [truth.hands[0].length, truth.hands[1].length],
    otherSeat: 1 - heroSeat,
    activePlayer: snapshot.views[data.hero]?.active_player ?? 0,
    seat: truthSeat(truth),
  };
};

export const project = (step: Step, mode: Mode, selection: Selection, data: ReviewData): ViewProjection => {
  const snapshot = mode === "before" && step.before ? step.before : step.after;
  if (selection === OPEN_VIEW) {
    return truthProjection(snapshot, data);
  }
  const selectedSeat = data.players.findIndex((player) => player.id === selection);
  return viewProjection(viewFor(snapshot, selection), selectedSeat);
};
