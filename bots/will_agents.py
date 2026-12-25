"""Ports of heuristic agents from WillDinauer/Hanamikoji-Game.

Upstream commit f4aa0182c76600eb2849a512bdb501ad45ca3bfd (no license file found).
DiverseAgent is omitted: after its loop it returns random.choice(possible_actions),
so it behaves identically to RandomAgent.
"""
from __future__ import annotations

import random
import sys

from hanamikoji.botlib import serve

RNG = random.Random()
SIZES = {"secret": 1, "trade_off": 2, "gift": 3, "competition": 4}
NAMES = {size: name for name, size in SIZES.items()}
CLEVER_GRID = (
    (0.09, 0.54, 0.24, 0.11),
    (0.35, 0.17, 0.30, 0.17),
    (0.38, 0.14, 0.24, 0.22),
    (0.17, 0.13, 0.20, 0.48),
)


def _actions_for_move(hand_size: int, move: int) -> list[tuple[int, ...]]:
    actions: list[tuple[int, ...]] = []
    if move == 1:
        actions.extend((j,) for j in range(hand_size))
    elif move == 2:
        actions.extend(
            (j, k) for j in range(hand_size) for k in range(j + 1, hand_size)
        )
    elif move == 3:
        actions.extend(
            (j, k, l)
            for j in range(hand_size)
            for k in range(j + 1, hand_size)
            for l in range(k + 1, hand_size)
        )
    else:
        for j in range(hand_size):
            for k in range(j + 1, hand_size):
                for l in range(k + 1, hand_size):
                    for m in range(l + 1, hand_size):
                        actions.extend(((j, k, l, m), (j, l, k, m), (j, m, k, l)))
    return actions


def _all_actions(hand_size: int, moves: list[int]) -> list[tuple[int, ...]]:
    actions: list[tuple[int, ...]] = []
    for move in moves:
        actions.extend(_actions_for_move(hand_size, move))
    return actions


def _to_payload(hand: list[int], action: tuple[int, ...]) -> dict:
    cards = [hand[i] for i in action]
    if len(cards) == 1:
        return {"action": "secret", "card": cards[0]}
    if len(cards) == 2:
        return {"action": "trade_off", "cards": cards}
    if len(cards) == 3:
        return {"action": "gift", "cards": cards}
    return {"action": "competition", "groups": [cards[:2], cards[2:]]}


def _pick_extreme(hand: list[int], move: int, maximize: bool) -> tuple[int, ...]:
    actions = _actions_for_move(len(hand), move)
    best = actions[0]
    best_total = -1 if maximize else 100
    for action in actions:
        total = sum(hand[i] for i in action)
        if maximize and total > best_total:
            best, best_total = action, total
        elif not maximize and total < best_total:
            best, best_total = action, total
    return best


def _available_sizes(state: dict) -> list[int]:
    return sorted(SIZES[name] for name in state["actions_available"])


def _random_action(state: dict) -> dict:
    actions = _all_actions(len(state["hand"]), _available_sizes(state))
    return _to_payload(state["hand"], RNG.choice(actions))


def _max_or_min_action(state: dict, maximize: bool) -> dict:
    move = RNG.choice(_available_sizes(state))
    return _to_payload(state["hand"], _pick_extreme(state["hand"], move, maximize))


def _clever_action(state: dict) -> dict:
    moves = _available_sizes(state)
    row = CLEVER_GRID[4 - len(moves)]
    weights = tuple(row[move - 1] for move in moves)
    move = RNG.choices(moves, weights=weights, k=1)[0]
    return _to_payload(state["hand"], _pick_extreme(state["hand"], move, True))


def _respond(state: dict, offer: dict, mode: str) -> int:
    if offer["kind"] == "gift":
        cards = offer["cards"]
        if mode == "random":
            return RNG.randrange(3)
        if mode == "max":
            best_idx, maximum = -1, 0
            for i in range(3):
                if cards[i] > maximum:
                    best_idx, maximum = i, cards[i]
            return best_idx if best_idx >= 0 else 2
        return 2  # MinAgent starts at 0 and cards are non-negative, so it takes the last option.
    groups = offer["groups"]
    if mode == "random":
        return RNG.randrange(2)
    first, second = sum(groups[0]), sum(groups[1])
    if mode == "max":
        return 0 if first > second else 1
    return 0 if first < second else 1


def make_handlers(kind: str):
    if kind == "random":
        action = _random_action
        mode = "random"
    elif kind == "max":
        action = lambda s: _max_or_min_action(s, True)
        mode = "max"
    elif kind == "min":
        action = lambda s: _max_or_min_action(s, False)
        mode = "min"
    elif kind == "clever":
        action = _clever_action
        mode = "max"
    else:
        raise SystemExit(f"unknown Will agent kind: {kind}")
    return action, lambda s, offer: _respond(s, offer, mode)


if __name__ == "__main__":
    kind = sys.argv[1] if len(sys.argv) > 1 else "max"
    on_action, on_offer = make_handlers(kind)
    serve(f"will_{kind}", "1.0", on_action, on_offer)
