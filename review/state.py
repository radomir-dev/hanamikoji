"""Deterministic round state and per-player snapshots for log review."""
from __future__ import annotations

from hanamikoji.cards import GEISHA_VALUES
from hanamikoji.rules import Game

from .events import BgaLogError


class FixedDealGame(Game):
    def __init__(self, deal: dict, marks: list[int], round_index: int):
        self._deal = deal
        super().__init__(seed=0, max_rounds=1)
        self.marks = list(marks)
        self.round = round_index
        self.winner = None

    def _setup_round(self) -> None:
        deal = self._deal
        first = deal["first_player"]
        self.first_player = first
        self.hands = [[], []]
        self.public = [[0] * 7, [0] * 7]
        self.secrets = [None, None]
        self.discards = [[], []]
        self.used = [set(), set()]
        self.turns_taken = 0
        self.pending = None
        self.history = []
        self.removed = deal["removed"]
        self.draw_pile = list(reversed([deal["start_draw"], *deal["later_draws"]]))
        self.hands[first] = sorted(deal["first_hand"])
        self.hands[1 - first] = sorted(deal["second_hand"])
        self._draw_and_wait()
        self._drawn = None  # round-start draw is only part of the 7-card newHand

    def _finish_turn(self) -> None:
        self.turns_taken += 1
        self._drawn = None
        if self.turns_taken == 8:
            self.waiting = ("reveal", None)
            return
        active = self.first_player ^ (self.turns_taken % 2)
        self.waiting = ("draw", active)

    def draw_pending_card(self) -> int:
        if self.waiting[0] != "draw":
            raise BgaLogError(f"not waiting for a draw: {self.waiting}")
        active = self.waiting[1]
        card = self.draw_pile.pop()
        self.hands[active].append(card)
        self.hands[active].sort()
        self._drawn = card
        self.waiting = ("action", active)
        return card

    def reveal_and_score(self) -> int | None:
        if self.waiting[0] != "reveal":
            raise BgaLogError(f"not waiting for reveal: {self.waiting}")
        self._score_round()
        qualified = self._winner_after_round()
        self.winner = None
        self.waiting = ("scored", None)
        return qualified


def _offer(game: FixedDealGame, players: list[dict]) -> dict | None:
    pending = game.pending
    if pending is None:
        return None
    offerer = players[pending["active"]]["id"]
    if pending["kind"] == "gift":
        return {"kind": "gift", "cards": list(pending["cards"]), "offerer": offerer}
    return {
        "kind": "competition",
        "groups": [list(group) for group in pending["groups"]],
        "offerer": offerer,
    }


def _truth(game: FixedDealGame, players: list[dict]) -> dict:
    return {
        "marks": list(game.marks),
        "score": [game.score(0), game.score(1)],
        "geishas": [game.geisha_count(0), game.geisha_count(1)],
        "public": [list(game.public[0]), list(game.public[1])],
        "hands": [sorted(game.hands[0]), sorted(game.hands[1])],
        "secrets": list(game.secrets),
        "discards": [sorted(game.discards[0]), sorted(game.discards[1])],
        "used": [sorted(game.used[0]), sorted(game.used[1])],
        "pending": _offer(game, players),
        "deck_remaining": len(game.draw_pile),
        "removed": game.removed,
    }


def _view(game: FixedDealGame, seat: int, revealed: bool, players: list[dict]) -> dict:
    view = game.view(seat)
    other = 1 - seat
    view["pending"] = _offer(game, players)
    view["hand_counts"] = [len(game.hands[0]), len(game.hands[1])]
    view["opponent_hidden"] = {
        "secret": game.secrets[other] is not None and not revealed,
        "discards": len(game.discards[other]),
    }
    view["secrets_revealed"] = revealed
    view["revealed_secrets"] = list(game.secrets) if revealed else None
    if revealed and view["secret"] is not None:
        view["unseen_counts"][view["secret"]] += 1  # secret is already in public
    return view


def snapshot(game: FixedDealGame, players: list[dict], revealed: bool = False) -> dict:
    return {
        "views": {
            player["id"]: _view(game, seat, revealed, players)
            for seat, player in enumerate(players)
        },
        "truth": _truth(game, players),
        "revealed": revealed,
    }


def winner_after(marks: list[int]) -> int | None:
    scores = [
        sum(value for geisha, value in enumerate(GEISHA_VALUES) if marks[geisha] == seat)
        for seat in (0, 1)
    ]
    counts = [marks.count(seat) for seat in (0, 1)]
    qualifies = [counts[seat] >= 4 or scores[seat] >= 11 for seat in (0, 1)]
    if not any(qualifies):
        return None
    if all(qualifies):
        if scores[0] != scores[1]:
            return 0 if scores[0] > scores[1] else 1
        return -1
    return 0 if qualifies[0] else 1
