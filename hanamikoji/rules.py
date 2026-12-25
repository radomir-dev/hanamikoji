"""Hanamikoji rules engine for the base four actions."""
from __future__ import annotations

import random

from .cards import ACTIONS, FULL_DECK, GEISHA_VALUES
from .validation import IllegalMove, card_int, card_list, take
from .views import player_view

MAX_ROUNDS_DEFAULT = 100


class Game:
    def __init__(self, seed: int, max_rounds: int = MAX_ROUNDS_DEFAULT):
        self.seed = seed
        self.max_rounds = max_rounds
        self.rng = random.Random(seed)
        self.round = 0
        self.first_player = 0
        self.marks = [-1] * 7
        self.turns_taken = 0
        self.winner: int | None = None
        self.waiting: tuple[str, int] | None = None
        self.pending: dict | None = None
        self._drawn: int | None = None
        self._setup_round()

    def _setup_round(self) -> None:
        deck = FULL_DECK.copy()
        self.rng.shuffle(deck)
        self.hands = [sorted(deck[:6]), sorted(deck[6:12])]
        self.removed = deck[12]
        self.draw_pile = deck[13:]
        self.public = [[0] * 7, [0] * 7]
        self.secrets: list[int | None] = [None, None]
        self.discards: list[list[int]] = [[], []]
        self.used: list[set[str]] = [set(), set()]
        self.turns_taken = 0
        self.pending = None
        self.history: list[dict] = []
        self._draw_and_wait()

    def _draw_and_wait(self) -> None:
        active = self.first_player ^ (self.turns_taken % 2)
        card = self.draw_pile.pop()
        self.hands[active].append(card)
        self.hands[active].sort()
        self._drawn = card
        self.waiting = ("action", active)

    def score(self, player: int) -> int:
        return sum(v for g, v in enumerate(GEISHA_VALUES) if self.marks[g] == player)

    def geisha_count(self, player: int) -> int:
        return sum(1 for owner in self.marks if owner == player)

    def view(self, player: int) -> dict:
        return player_view(self, player)

    def apply_action(self, player: int, action: dict) -> None:
        if self.waiting != ("action", player):
            raise IllegalMove(f"player {player} is not choosing an action")
        if not isinstance(action, dict):
            raise IllegalMove("action must be an object")
        name = action.get("action")
        if name not in ACTIONS:
            raise IllegalMove(f"unknown action: {name!r}")
        if name in self.used[player]:
            raise IllegalMove(f"action already used: {name}")
        if name == "secret":
            card = card_int(action.get("card"))
            take(self.hands, player, [card])
            self.secrets[player] = card
            self.history.append({"seat": player, "action": name, "cards": [card]})
        elif name == "trade_off":
            cards = card_list(action.get("cards"), 2)
            take(self.hands, player, cards)
            self.discards[player] = list(cards)
            self.history.append({"seat": player, "action": name, "cards": list(cards)})
        elif name == "gift":
            cards = card_list(action.get("cards"), 3)
            take(self.hands, player, cards)
            self.used[player].add(name)
            self.pending = {"kind": "gift", "cards": cards, "active": player}
            self.waiting = ("choice", 1 - player)
            self.history.append({"seat": player, "action": name, "cards": cards, "choice": None})
            return
        else:
            groups = action.get("groups")
            if not isinstance(groups, list) or len(groups) != 2:
                raise IllegalMove("competition needs two groups")
            groups = [card_list(group, 2) for group in groups]
            take(self.hands, player, groups[0] + groups[1])
            self.used[player].add(name)
            self.pending = {"kind": "competition", "groups": groups, "active": player}
            self.waiting = ("choice", 1 - player)
            self.history.append(
                {"seat": player, "action": name, "groups": groups, "choice": None}
            )
            return
        self.used[player].add(name)
        self._finish_turn()

    def apply_choice(self, player: int, choice: object) -> None:
        if self.waiting != ("choice", player) or self.pending is None:
            raise IllegalMove(f"player {player} is not choosing an offer")
        if isinstance(choice, bool) or not isinstance(choice, int):
            raise IllegalMove("choice must be an integer")
        active = self.pending["active"]
        if self.pending["kind"] == "gift":
            cards = self.pending["cards"]
            if not 0 <= choice < len(cards):
                raise IllegalMove(f"choice out of range: {choice}")
            self._place(player, cards[choice])
            for i, card in enumerate(cards):
                if i != choice:
                    self._place(active, card)
        else:
            groups = self.pending["groups"]
            if not 0 <= choice < len(groups):
                raise IllegalMove(f"choice out of range: {choice}")
            for card in groups[choice]:
                self._place(player, card)
            for card in groups[1 - choice]:
                self._place(active, card)
        self.history[-1]["choice"] = choice
        self.pending = None
        self._finish_turn()

    def _place(self, player: int, card: int) -> None:
        self.public[player][card] += 1

    def _finish_turn(self) -> None:
        self.turns_taken += 1
        self._drawn = None
        if self.turns_taken == 8:
            self._score_round()
        else:
            self._draw_and_wait()

    def _score_round(self) -> None:
        for player in (0, 1):
            if self.secrets[player] is not None:
                self._place(player, self.secrets[player])
        for g in range(7):
            mine, theirs = self.public[0][g], self.public[1][g]
            if mine > theirs:
                self.marks[g] = 0
            elif theirs > mine:
                self.marks[g] = 1
        winner = self._winner_after_round()
        if winner is not None:
            self.winner = winner
            self.waiting = None
            return
        if self.round + 1 >= self.max_rounds:
            self.winner = self._tiebreak()
            self.waiting = None
            return
        self.round += 1
        self.first_player ^= 1
        self._setup_round()

    def _winner_after_round(self) -> int | None:
        scores = [self.score(0), self.score(1)]
        qualifies = [
            self.geisha_count(p) >= 4 or scores[p] >= 11 for p in (0, 1)
        ]
        if not any(qualifies):
            return None
        if all(qualifies):
            if scores[0] != scores[1]:
                return 0 if scores[0] > scores[1] else 1
            return -1
        return 0 if qualifies[0] else 1

    def _tiebreak(self) -> int:
        s0, s1 = self.score(0), self.score(1)
        if s0 != s1:
            return 0 if s0 > s1 else 1
        g0, g1 = self.geisha_count(0), self.geisha_count(1)
        if g0 != g1:
            return 0 if g0 > g1 else 1
        return -1
