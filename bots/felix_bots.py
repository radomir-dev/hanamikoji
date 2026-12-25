"""Ports of bots from felixbauckholt/hanamikoji (basic_players.py).

Upstream commit bbc321854b9a725f664cd27b3c3a274bd016f7d0 (no license file found).
"""
from __future__ import annotations

import random
import sys
from itertools import combinations

from hanamikoji.botlib import serve

RNG = random.Random()


def _sample(hand: list[int], count: int) -> list[int]:
    return RNG.sample(hand, count)


def _remove(hand: list[int], cards: list[int]) -> list[int]:
    remaining = hand[:]
    for card in cards:
        remaining.remove(card)
    return remaining


def robert_action(state: dict) -> dict:
    hand = state["hand"]
    action = RNG.choice(state["actions_available"])
    if action == "secret":
        return {"action": "secret", "card": RNG.choice(hand)}
    if action == "trade_off":
        return {"action": "trade_off", "cards": _sample(hand, 2)}
    if action == "gift":
        return {"action": "gift", "cards": _sample(hand, 3)}
    picks = _sample(hand, 4)
    return {"action": "competition", "groups": [picks[:2], picks[2:]]}


def robert_offer(state: dict, offer: dict) -> int:
    return RNG.randrange(3 if offer["kind"] == "gift" else 2)


def _keri_action(state: dict, smarter_react: bool) -> dict:
    hand = state["hand"]
    if "secret" in state["actions_available"]:
        return {"action": "secret", "card": max(hand)}
    if "trade_off" in state["actions_available"]:
        return {"action": "trade_off", "cards": sorted(hand)[:2]}
    if "gift" in state["actions_available"]:
        return {"action": "gift", "cards": _sample(hand, 3)}
    picks = _sample(hand, 4)
    return {"action": "competition", "groups": [picks[:2], picks[2:]]}


def _keri_offer(state: dict, offer: dict, smarter_react: bool) -> int:
    if offer["kind"] == "competition":
        return RNG.randrange(2)
    if smarter_react:
        return max(range(3), key=lambda i: offer["cards"][i])
    return RNG.randrange(3)


def pink5_value(state: dict, p: int, own_add: int, opp_add: int) -> int:
    played = state["public"][p][6] + own_add
    hidden = 1 if state["secret"] == 6 else 0
    opp = state["public"][1 - p][6] + opp_add
    return played + hidden - opp


def pink5_candidates(state: dict, p: int):
    hand = state["hand"]
    available = state["actions_available"]
    if "secret" in available:
        for card in sorted(set(hand)):
            yield pink5_value(state, p, 0, 0) + (1 if card == 6 else 0), {
                "action": "secret", "card": card,
            }
    if "trade_off" in available:
        for i, j in combinations(range(len(hand)), 2):
            yield pink5_value(state, p, 0, 0), {"action": "trade_off", "cards": [hand[i], hand[j]]}
    if "gift" in available:
        for indices in combinations(range(len(hand)), 3):
            offered = [hand[i] for i in indices]
            worst = min(
                pink5_value(state, p, sum(c == 6 for c in offered) - (c == 6), c == 6)
                for c in set(offered)
            )
            yield worst, {"action": "gift", "cards": offered}
    if "competition" in available:
        for indices in combinations(range(len(hand)), 4):
            cards = [hand[i] for i in indices]
            for groups in (
                ([cards[0], cards[1]], [cards[2], cards[3]]),
                ([cards[0], cards[2]], [cards[1], cards[3]]),
                ([cards[0], cards[3]], [cards[1], cards[2]]),
            ):
                pink_a = sum(c == 6 for c in groups[0])
                pink_b = sum(c == 6 for c in groups[1])
                worst = min(
                    pink5_value(state, p, pink_b, pink_a),
                    pink5_value(state, p, pink_a, pink_b),
                )
                yield worst, {"action": "competition", "groups": groups}


def pink5_action(state: dict) -> dict:
    p = state["player"]
    best_score = None
    best_action = None
    for score, action in pink5_candidates(state, p):
        if best_score is None or score > best_score:
            best_score, best_action = score, action
    return best_action


def pink5_offer(state: dict, offer: dict) -> int:
    p = state["player"]
    options = []
    if offer["kind"] == "gift":
        cards = offer["cards"]
        for i in range(3):
            ours = sum(card == 6 for k, card in enumerate(cards) if k != i)
            options.append(pink5_value(state, p, ours, cards[i] == 6))
    else:
        groups = offer["groups"]
        for i in range(2):
            options.append(
                pink5_value(
                    state, p, sum(c == 6 for c in groups[1 - i]), sum(c == 6 for c in groups[i])
                )
            )
    return max(range(len(options)), key=lambda i: options[i])


def make_handlers(kind: str):
    if kind == "robert":
        return robert_action, robert_offer
    if kind == "keri":
        return (lambda s: _keri_action(s, False)), (lambda s, o: _keri_offer(s, o, False))
    if kind == "smarter_keri":
        return (lambda s: _keri_action(s, True)), (lambda s, o: _keri_offer(s, o, True))
    if kind == "pink5":
        return pink5_action, pink5_offer
    raise SystemExit(f"unknown felix bot kind: {kind}")


if __name__ == "__main__":
    kind = sys.argv[1] if len(sys.argv) > 1 else "robert"
    action, offer = make_handlers(kind)
    serve(f"felix_{kind}", "1.0", action, offer)
