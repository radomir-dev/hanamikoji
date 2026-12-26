export function namesFor(data) {
  return Object.fromEntries(data.players.map((player) => [player.id, player.name]));
}

export function defaultMode(step) {
  return (step.kind === "action" || step.kind === "response") && step.before ? "before" : "after";
}

function truthSeat(truth) {
  return (seat) => ({
    seenHand: true,
    hand: truth.hands[seat],
    handCount: truth.hands[seat].length,
    seenDiscards: true,
    discards: truth.discards[seat],
    hiddenDiscards: 0,
    used: truth.used[seat],
    secret: truth.secrets[seat],
  });
}

function truthProjection(truth) {
  return {
    truth: true,
    marks: truth.marks,
    score: truth.score,
    geishas: truth.geishas,
    public: truth.public,
    pending: truth.pending,
    handCounts: truth.hands.map((hand) => hand.length),
    deckRemaining: truth.deck_remaining,
    removed: truth.removed,
    seat: truthSeat(truth),
  };
}

function secretFor(seat, own, view) {
  if (own) {
    return view.secret;
  }
  if (view.secrets_revealed) {
    return (view.revealed_secrets || [])[seat] ?? null;
  }
  if (view.opponent_hidden.secret) {
    return "?";
  }
  return null;
}

function viewSeat(view, selectedSeat) {
  return (seat) => {
    const own = seat === selectedSeat;
    return {
      seenHand: own,
      hand: own ? view.hand : null,
      handCount: view.hand_counts[seat],
      seenDiscards: own,
      discards: own ? view.discards : [],
      hiddenDiscards: own ? 0 : view.opponent_hidden.discards,
      used: view.actions_used[seat],
      secret: secretFor(seat, own, view),
    };
  };
}

function viewProjection(view, selectedSeat) {
  const geishas = [0, 1].map((seat) => view.geisha_owner.filter((owner) => owner === seat).length);
  return {
    truth: false,
    marks: view.geisha_owner,
    score: view.score,
    geishas,
    public: view.public,
    pending: view.pending,
    handCounts: view.hand_counts,
    deckRemaining: view.draw_pile_remaining,
    unseen: view.unseen_counts,
    opponentHidden: view.opponent_hidden,
    otherSeat: 1 - selectedSeat,
    activePlayer: view.active_player,
    seat: viewSeat(view, selectedSeat),
  };
}

export function project(step, mode, selection, data) {
  const snapshot = mode === "before" && step.before ? step.before : step.after;
  if (selection === "truth") {
    return truthProjection(snapshot.truth);
  }
  const selectedSeat = data.players.findIndex((player) => player.id === selection);
  return viewProjection(snapshot.views[selection], selectedSeat);
}
