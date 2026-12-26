import { cardFace, esc } from "./ui.js";

export function namesFor(data) {
  return Object.fromEntries(data.players.map((player) => [player.id, player.name]));
}

export function defaultMode(step) {
  return (step.kind === "action" || step.kind === "response") && step.before ? "before" : "after";
}

export function project(step, mode, selection, data) {
  const snapshot = mode === "before" && step.before ? step.before : step.after;
  if (selection === "truth") {
    const truth = snapshot.truth;
    return {
      truth: true, marks: truth.marks, score: truth.score, geishas: truth.geishas,
      public: truth.public, pending: truth.pending, handCounts: truth.hands.map((hand) => hand.length),
      deckRemaining: truth.deck_remaining, removed: truth.removed,
      seat: (seat) => ({
        seenHand: true, hand: truth.hands[seat], handCount: truth.hands[seat].length,
        seenDiscards: true, discards: truth.discards[seat], hiddenDiscards: 0,
        used: truth.used[seat], secret: truth.secrets[seat],
      }),
    };
  }
  const view = snapshot.views[selection];
  const selectedSeat = data.players.findIndex((player) => player.id === selection);
  const otherSeat = 1 - selectedSeat;
  const geishas = [0, 1].map((seat) => view.geisha_owner.filter((owner) => owner === seat).length);
  return {
    truth: false, marks: view.geisha_owner, score: view.score, geishas, public: view.public,
    pending: view.pending, handCounts: view.hand_counts, deckRemaining: view.draw_pile_remaining,
    unseen: view.unseen_counts, opponentHidden: view.opponent_hidden, otherSeat,
    activePlayer: view.active_player,
    seat: (seat) => {
      const own = seat === selectedSeat;
      let secret = null;
      if (own) secret = view.secret;
      else if (view.secrets_revealed) secret = (view.revealed_secrets || [])[seat] ?? null;
      else if (view.opponent_hidden.secret) secret = "?";
      return {
        seenHand: own, hand: own ? view.hand : null, handCount: view.hand_counts[seat],
        seenDiscards: own, discards: own ? view.discards : [],
        hiddenDiscards: own ? 0 : view.opponent_hidden.discards,
        used: view.actions_used[seat], secret,
      };
    },
  };
}

export function pendingHtml(pending, data, names) {
  if (!pending) return "";
  const cards = data.cards;
  const cardList = (list) => `<span class="card-stack">${[...list].sort((a, b) => a - b)
    .map((card) => cardFace(card, cards)).join("")}</span>`;
  const offerer = names[pending.offerer] || pending.offerer;
  if (pending.kind === "gift") {
    return `<div class="pending-offer"><strong>${esc(offerer)} oferuje Kompromis</strong>` +
      `${cardList(pending.cards)}<span class="muted">Drugi gracz wybiera 1 kartę.</span></div>`;
  }
  const groups = pending.groups.map((group) => `<span class="offer-group">${cardList(group)}</span>`)
    .join(`<span class="muted">albo</span>`);
  return `<div class="pending-offer"><strong>${esc(offerer)} oferuje Podwójny Podarunek</strong>` +
    `${groups}<span class="muted">Drugi gracz wybiera zestaw.</span></div>`;
}
