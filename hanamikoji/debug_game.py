"""Controlled-card variant of the rules engine for the debugger."""
from __future__ import annotations

from collections import Counter

from .cards import CARD_COUNTS, FULL_DECK
from .rules import Game
from .validation import IllegalMove, card_int

HUMAN = 0
BOT = 1
BOT_HAND_SIZE = 6


def card_counts(cards: list[int]) -> list[int]:
    counts = [0] * len(CARD_COUNTS)
    for card in cards:
        counts[card] += 1
    return counts


def trivial_offer_choice(pending: dict | None) -> int | None:
    if pending is None:
        return None
    if pending["kind"] == "gift":
        return 0 if len(set(pending["cards"])) == 1 else None
    groups = pending["groups"]
    return 0 if sorted(groups[0]) == sorted(groups[1]) else None


def validate_bot_hand(cards: object) -> list[int]:
    if not isinstance(cards, list) or len(cards) != BOT_HAND_SIZE:
        raise IllegalMove(f"bot hand must contain exactly {BOT_HAND_SIZE} cards")
    hand = sorted(card_int(card) for card in cards)
    counts = Counter(hand)
    for card, count in counts.items():
        if count > CARD_COUNTS[card]:
            raise IllegalMove(f"deck only has {CARD_COUNTS[card]} copies of card {card}")
    return hand


class DebugGame(Game):
    def __init__(self, first_player: int = HUMAN, max_rounds: int = 100):
        self.seed = 0
        self.max_rounds = max_rounds
        self.round = 0
        self.first_player = first_player
        self.match_first_player = first_player
        self.marks = [-1] * 7
        self.turns_taken = 0
        self.winner = None
        self.waiting = ("setup", HUMAN)
        self.pending = None
        self._drawn = None
        self.hands = [[], []]
        self.removed = None
        self.draw_pile = []
        self.public = [[0] * 7, [0] * 7]
        self.secrets: list[int | None] = [None, None]
        self.discards: list[list[int]] = [[], []]
        self.used: list[set[str]] = [set(), set()]
        self.history: list[dict] = []
        self.secret_pending = False
        self.unknown_trade_off = 0
        self.box_info: dict | None = None

    def _setup_round(self) -> None:
        self.hands = [[], []]
        self.draw_pile = []
        self.public = [[0] * 7, [0] * 7]
        self.secrets = [None, None]
        self.discards = [[], []]
        self.used = [set(), set()]
        self.turns_taken = 0
        self.pending = None
        self.history = []
        self._drawn = None
        self.secret_pending = False
        self.unknown_trade_off = 0
        self.waiting = ("setup", HUMAN)

    def setup_round(self, bot_hand: object) -> None:
        if self.waiting[0] != "setup":
            raise IllegalMove("round is already in progress")
        hand = validate_bot_hand(bot_hand)
        pool = FULL_DECK.copy()
        for card in hand:
            pool.remove(card)
        self.removed = None
        self.secret_pending = False
        self.unknown_trade_off = 0
        self.box_info = None
        self.hands = [pool, hand]
        self.draw_pile = [0] * 7  # bots only read the remaining count
        active = self.first_player ^ (self.turns_taken % 2)
        self.waiting = ("draw", BOT) if active == BOT else ("action", HUMAN)
        self._drawn = None

    def _draw_and_wait(self) -> None:
        active = self.first_player ^ (self.turns_taken % 2)
        self._drawn = None
        if self.draw_pile:
            self.draw_pile.pop()
        self.waiting = ("draw", BOT) if active == BOT else ("action", HUMAN)

    def supply_bot_draw(self, card: object) -> None:
        if self.waiting != ("draw", BOT):
            raise IllegalMove("bot is not waiting for a draw")
        card = card_int(card)
        if card not in self.hands[HUMAN]:
            raise IllegalMove(f"card {card} is not in the remaining pool")
        self.hands[HUMAN].remove(card)
        self.hands[BOT].append(card)
        self.hands[BOT].sort()
        self._drawn = card
        self.waiting = ("action", BOT)

    def apply_hidden_action(self, player: int, name: str) -> None:
        if player != HUMAN:
            raise IllegalMove("only the opponent can play a hidden action")
        if self.waiting != ("action", player):
            raise IllegalMove(f"player {player} is not choosing an action")
        if name not in ("secret", "trade_off"):
            raise IllegalMove(f"action needs cards: {name!r}")
        if name in self.used[player]:
            raise IllegalMove(f"action already used: {name}")
        self.used[player].add(name)
        if name == "secret":
            self.secret_pending = True
            self.history.append({"seat": player, "action": name, "cards": [None]})
        else:
            self.unknown_trade_off += 2
            self.history.append({"seat": player, "action": name, "cards": [None, None]})
        self._finish_turn()

    def reveal_secret(self, card: object) -> None:
        if self.waiting != ("reveal", HUMAN):
            raise IllegalMove("there is no hidden secret to reveal")
        card = card_int(card)
        if card not in self.hands[HUMAN]:
            raise IllegalMove(f"card {card} is not in the remaining pool")
        self.hands[HUMAN].remove(card)
        self.secrets[HUMAN] = card
        self.secret_pending = False
        self._score_round()

    def _finish_turn(self) -> None:
        self.turns_taken += 1
        self._drawn = None
        if self.turns_taken == 8:
            if self.secret_pending:
                self.waiting = ("reveal", HUMAN)
            else:
                self._score_round()
        else:
            self._draw_and_wait()

    def _score_round(self) -> None:
        self.box_info = {
            "bot": self._bot_unseen_counts(),
            "opponent": card_counts(self.hands[HUMAN]),
        }
        if self.unknown_trade_off == 0 and len(self.hands[HUMAN]) == 1:
            self.removed = self.hands[HUMAN].pop()
        super()._score_round()

    def _bot_unseen_counts(self) -> list[int]:
        counts = list(CARD_COUNTS)
        for g in range(len(counts)):
            counts[g] -= self.public[HUMAN][g] + self.public[BOT][g]
        for card in self.hands[BOT] + self.discards[BOT]:
            counts[card] -= 1
        for card in self.secrets:
            if card is not None:
                counts[card] -= 1
        return counts
