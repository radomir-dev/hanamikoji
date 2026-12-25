"""Port of AntoninLoubiere/Hanamikoji Python champion (players/python/Champion.py).

Upstream commit a2c4642fd226f8e4e7a90cc21464d81b1086297e (AGPL-3.0).
"""
from __future__ import annotations

from hanamikoji.botlib import serve


def on_action(state: dict) -> dict:
    hand = state["hand"]
    available = state["actions_available"]
    if "secret" in available:
        return {"action": "secret", "card": hand[0]}
    if "trade_off" in available:
        return {"action": "trade_off", "cards": [hand[0], hand[1]]}
    if "gift" in available:
        return {"action": "gift", "cards": [hand[0], hand[1], hand[2]]}
    return {"action": "competition", "groups": [[hand[0], hand[1]], [hand[2], hand[3]]]}


def on_offer(state: dict, offer: dict) -> int:
    return 2 if offer["kind"] == "gift" else 1


if __name__ == "__main__":
    serve("prologin_champion", "1.0", on_action, on_offer)
