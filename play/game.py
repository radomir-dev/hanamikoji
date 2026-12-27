"""Standard rules game with round-end pauses and reviewable event recording."""
from __future__ import annotations

import copy
import time

from hanamikoji import rules
from hanamikoji.validation import IllegalMove

BOT = 0
HUMAN = 1
SEAT_IDS = ("bot", "human")


class PlayGame(rules.Game):
    def __init__(self, seed: int, max_rounds: int = rules.MAX_ROUNDS_DEFAULT, first_player: int = BOT):
        self.round_records: list[dict] = []
        self._round_record: dict | None = None
        self._move_id = 0
        self._started = time.time()
        self._initial_first_player = first_player
        super().__init__(seed, max_rounds)

    def _next_event_meta(self) -> tuple[int, float]:
        self._move_id += 1
        return self._move_id, round(time.time() - self._started, 3)

    def _setup_round(self) -> None:
        if not self.round_records:
            self.first_player = self._initial_first_player
        super()._setup_round()
        first = self.first_player
        hand = list(self.hands[first])
        drawn = self._drawn
        if drawn is None:
            raise IllegalMove("round setup did not draw a card")
        hand.remove(drawn)
        deal = {
            "first_player": first,
            "first_hand": sorted(hand),
            "second_hand": sorted(self.hands[1 - first]),
            "start_draw": drawn,
            "later_draws": [],
            "removed": self.removed,
        }
        self._round_record = {"number": self.round + 1, "deal": deal, "events": []}
        self.round_records.append(self._round_record)

    def _draw_and_wait(self) -> None:
        super()._draw_and_wait()
        if self.turns_taken == 0 or self._round_record is None or self._drawn is None:
            return
        active = self.first_player ^ (self.turns_taken % 2)
        self._round_record["deal"]["later_draws"].append(self._drawn)
        move_id, timestamp = self._next_event_meta()
        self._round_record["events"].append(
            {
                "kind": "draw",
                "actor": SEAT_IDS[active],
                "card": self._drawn,
                "move_id": move_id,
                "time": timestamp,
            }
        )

    def apply_action(self, player: int, action: dict) -> None:
        record = self._round_record
        if record is None:
            raise IllegalMove("no active round")
        start = len(record["events"])
        move_id, timestamp = self._next_event_meta()
        super().apply_action(player, action)
        record["events"].insert(
            start,
            {
                "kind": "action",
                "actor": SEAT_IDS[player],
                "action": copy.deepcopy(action),
                "move_id": move_id,
                "time": timestamp,
            },
        )

    def apply_choice(self, player: int, choice: object) -> None:
        record = self._round_record
        if record is None:
            raise IllegalMove("no active round")
        pending = copy.deepcopy(self.pending)
        start = len(record["events"])
        move_id, timestamp = self._next_event_meta()
        super().apply_choice(player, choice)
        if pending is None or not isinstance(choice, int) or isinstance(choice, bool):
            return
        if pending["kind"] == "gift":
            chosen = [pending["cards"][choice]]
        else:
            chosen = list(pending["groups"][choice])
        record["events"].insert(
            start,
            {
                "kind": "response",
                "actor": SEAT_IDS[player],
                "choice": choice,
                "chosen_cards": chosen,
                "move_id": move_id,
                "time": timestamp,
            },
        )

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
        move_id, timestamp = self._next_event_meta()
        if self._round_record is not None:
            self._round_record["events"].append(
                {
                    "kind": "score",
                    "favor_checks": [],
                    "move_id": move_id,
                    "time": timestamp,
                }
            )
        winner = self._winner_after_round()
        if winner is not None:
            self.winner = winner
            self.waiting = None
            return
        if self.round + 1 >= self.max_rounds:
            self.winner = self._tiebreak()
            self.waiting = None
            return
        self.waiting = ("round_end", None)

    def next_round(self) -> None:
        if self.waiting != ("round_end", None):
            raise IllegalMove("round is not finished")
        self.round += 1
        self.first_player ^= 1
        self._setup_round()
