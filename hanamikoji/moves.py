"""Legal move enumeration and random playout moves over a Game."""
from __future__ import annotations

import itertools
import random

from .cards import ACTIONS


def _combos(hand: list[int], size: int) -> list[tuple[int, ...]]:
    return sorted({tuple(sorted(combo)) for combo in itertools.combinations(hand, size)})


def _competition_partitions(hand: list[int]) -> list[list[list[int]]]:
    seen: set[tuple] = set()
    result: list[list[list[int]]] = []
    for combo in _combos(hand, 4):
        a, b, c, d = combo
        pairings = [((a, b), (c, d)), ((a, c), (b, d)), ((a, d), (b, c))]
        for left, right in pairings:
            canonical = tuple(sorted((tuple(sorted(left)), tuple(sorted(right)))))
            if canonical in seen:
                continue
            seen.add(canonical)
            result.append([list(canonical[0]), list(canonical[1])])
    return result


def actions_from_hand(hand: list[int], available: set[str] | list[str]) -> list[dict]:
    options = set(available) & set(ACTIONS)
    cards = sorted(hand)
    actions: list[dict] = []
    if "secret" in options:
        for card in sorted(set(cards)):
            actions.append({"action": "secret", "card": card})
    if "trade_off" in options:
        for pair in _combos(cards, 2):
            actions.append({"action": "trade_off", "cards": list(pair)})
    if "gift" in options:
        for trio in _combos(cards, 3):
            actions.append({"action": "gift", "cards": list(trio)})
    if "competition" in options:
        for groups in _competition_partitions(cards):
            actions.append({"action": "competition", "groups": groups})
    return actions


def legal_actions(game, seat: int) -> list[dict]:
    available = set(ACTIONS) - game.used[seat]
    return actions_from_hand(list(game.hands[seat]), available)


def legal_choices(game, chooser: int) -> list[int]:
    if game.pending is None or game.waiting != ("choice", chooser):
        raise ValueError("not waiting for a choice")
    if game.pending["kind"] == "gift":
        return list(range(len(game.pending["cards"])))
    return [0, 1]


def random_action(game, seat: int, rng: random.Random) -> dict:
    available = sorted(set(ACTIONS) - game.used[seat])
    kind = rng.choice(available)
    hand = sorted(game.hands[seat])
    if kind == "secret":
        return {"action": "secret", "card": rng.choice(hand)}
    if kind == "trade_off":
        return {"action": "trade_off", "cards": sorted(rng.sample(hand, 2))}
    if kind == "gift":
        return {"action": "gift", "cards": sorted(rng.sample(hand, 3))}
    cards = rng.sample(hand, 4)
    rng.shuffle(cards)
    return {"action": "competition", "groups": [sorted(cards[:2]), sorted(cards[2:])]}
