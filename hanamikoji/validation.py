"""Validation helpers for move payloads."""
from __future__ import annotations

from collections import Counter


class IllegalMove(Exception):
    pass


def card_int(value: object) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or not 0 <= value < 7:
        raise IllegalMove(f"invalid card: {value!r}")
    return value


def card_list(value: object, size: int) -> list[int]:
    if not isinstance(value, list) or len(value) != size:
        raise IllegalMove(f"expected {size} cards")
    return [card_int(card) for card in value]


def take(hands: list[list[int]], player: int, cards: list[int]) -> None:
    needed = Counter(cards)
    hand = Counter(hands[player])
    for card, count in needed.items():
        if hand[card] < count:
            raise IllegalMove(f"player {player} does not hold enough cards of {card}")
    for card in cards:
        hands[player].remove(card)
