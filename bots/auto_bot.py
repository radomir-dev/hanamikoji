"""Port of ChrisBrooksbank/autoHanamikoji BotBase (bot-base.ts).

Upstream commit f4d2626e43cbdc4d73521b18c09f8229621e9477 (no license file found).
"""
from __future__ import annotations

import random

from hanamikoji.botlib import serve

RNG = random.Random()


def _draw(hand: list[int], count: int) -> list[int]:
    picked = []
    pool = hand[:]
    for _ in range(count):
        index = RNG.randrange(len(pool))
        picked.append(pool.pop(index))
    return picked


def on_action(state: dict) -> dict:
    action = RNG.choice(state["actions_available"])
    hand = state["hand"]
    if action == "secret":
        return {"action": "secret", "card": _draw(hand, 1)[0]}
    if action == "trade_off":
        return {"action": "trade_off", "cards": _draw(hand, 2)}
    if action == "gift":
        return {"action": "gift", "cards": _draw(hand, 3)}
    cards = _draw(hand, 4)
    return {"action": "competition", "groups": [cards[:2], cards[2:]]}


def on_offer(state: dict, offer: dict) -> int:
    return 2 if offer["kind"] == "gift" else 1


if __name__ == "__main__":
    serve("auto_bot", "1.0", on_action, on_offer)
