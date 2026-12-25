"""Port of peter-seres/pyhanamikoji GUIAgent (arcade_game/gui_agent.py).

Upstream commit 0dd970e5612d12027a9cef9487c09230cc0ce8f4 (MIT).
"""
from __future__ import annotations

import random

from hanamikoji.botlib import serve

RNG = random.Random()


def on_action(state: dict) -> dict:
    action = RNG.choice(state["actions_available"])
    hand = state["hand"]
    if action == "secret":
        return {"action": "secret", "card": RNG.choice(hand)}
    if action == "trade_off":
        return {"action": "trade_off", "cards": RNG.sample(hand, 2)}
    if action == "gift":
        return {"action": "gift", "cards": RNG.sample(hand, 3)}
    cards = RNG.sample(hand, 4)
    return {"action": "competition", "groups": [cards[:2], cards[2:]]}


def on_offer(state: dict, offer: dict) -> int:
    return RNG.randrange(3 if offer["kind"] == "gift" else 2)


if __name__ == "__main__":
    serve("pyhanamikoji", "1.0", on_action, on_offer)
