"""Marginal hidden-card probabilities from the bot's point of view."""
from __future__ import annotations

import math

from hanamikoji.debug_game import BOT, HUMAN


def deck_remaining(turns_taken: int, phase: str) -> int:
    if phase == "setup":
        return 8
    if phase == "bot_draw":
        return max(0, 8 - turns_taken)
    return max(0, 7 - turns_taken)


def _at_least_one(total: int, copies: int, capacity: int) -> float:
    if capacity == 0 or copies == 0 or total == 0:
        return 0.0
    if total - copies < capacity:
        return 1.0
    return 1.0 - math.comb(total - copies, capacity) / math.comb(total, capacity)


def _group(key: str, capacity: int, unseen: list[int], total: int) -> dict:
    expected = [
        round(capacity * count / total, 3) if total else 0.0
        for count in unseen
    ]
    probabilities = [
        round(_at_least_one(total, count, capacity), 4)
        for count in unseen
    ]
    return {
        "key": key,
        "capacity": capacity,
        "expected": expected,
        "probabilities": probabilities,
    }


def hidden_stats(game, phase: str) -> dict | None:
    if phase == "setup":
        return None
    unseen = list(game.view(BOT)["unseen_counts"])
    total = sum(unseen)
    if total == 0:
        return None
    deck = deck_remaining(game.turns_taken, phase)
    box = 1
    secret = 1 if "secret" in game.used[HUMAN] and phase != "game_over" else 0
    discards = 2 if "trade_off" in game.used[HUMAN] else 0
    hand = total - deck - box - secret - discards
    if hand < 0:
        return None
    groups = [
        _group("hand", hand, unseen, total),
        _group("secret", secret, unseen, total),
        _group("discards", discards, unseen, total),
        _group("box", box, unseen, total),
        _group("deck", deck, unseen, total),
    ]
    return {"total": total, "unseen": unseen, "groups": groups}
