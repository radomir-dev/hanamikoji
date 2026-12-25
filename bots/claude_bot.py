"""Port of probablynotmagic/HanamikojiClaude (src/ai.js).

Upstream commit b448d59416ad920b621641cccdf6d91de9df43e2 (no license file found).
"""
from __future__ import annotations

import math
import random

from hanamikoji.botlib import serve

HAND_W = 0.4
RNG = random.Random()


def _evaluate(me: list[int], opp: list[int], hand: list[int], favor: list[int]) -> float:
    values = (2, 2, 2, 3, 3, 4, 5)
    score = 0.0
    locked_me = locked_opp = pts_me = pts_opp = 0
    for i in range(7):
        v = values[i]
        half = v / 2
        if me[i] > half:
            score += v * 1.25
            locked_me += 1
            pts_me += v
            continue
        if opp[i] > half:
            score -= v * 1.25
            locked_opp += 1
            pts_opp += v
            continue
        d = me[i] - opp[i] + HAND_W * hand[i]
        x = 0.35 * favor[i] if abs(d) < 0.01 else math.tanh(d * 0.9)
        score += v * x
    if locked_me >= 4 or pts_me >= 11:
        score += 20
    if locked_opp >= 4 or pts_opp >= 11:
        score -= 20
    return score


def _counts(cards: list[int]) -> list[int]:
    counts = [0] * 7
    for card in cards:
        counts[card] += 1
    return counts


def _add(base: list[int], cards: list[int]) -> list[int]:
    result = base[:]
    for card in cards:
        result[card] += 1
    return result


def _rest(hand: list[int], picked: list[int]) -> list[int]:
    remaining = hand[:]
    for card in picked:
        remaining.remove(card)
    return _counts(remaining)


def _view(state: dict) -> dict:
    p = state["player"]
    opp = 1 - p
    favor = []
    for owner in state["geisha_owner"]:
        if owner == p:
            favor.append(1)
        elif owner == opp:
            favor.append(-1)
        else:
            favor.append(0)
    return {
        "hand": state["hand"],
        "me": _add(state["public"][p], [state["secret"]] if state["secret"] is not None else []),
        "opp": state["public"][opp],
        "favor": favor,
        "used": set(state["actions_used"][p]),
    }


def _choose_action(view: dict) -> dict:
    hand = view["hand"]
    me, opp, favor, used = view["me"], view["opp"], view["favor"], view["used"]
    best = None

    def consider(score: float, move: dict) -> None:
        nonlocal best
        score += RNG.random() * 0.15
        if best is None or score > best["score"]:
            best = {"score": score, **move}

    if "secret" not in used:
        for card in sorted(set(hand)):
            consider(_evaluate(_add(me, [card]), opp, _rest(hand, [card]), favor),
                     {"action": "secret", "card": card})
    if "trade_off" not in used:
        for pair in _combinations(hand, 2):
            consider(_evaluate(me, opp, _rest(hand, pair), favor), {"action": "trade_off", "cards": pair})
    if "gift" not in used:
        for triple in _combinations(hand, 3):
            rest = _rest(hand, triple)
            worst = min(
                _evaluate(_add(me, triple[:i] + triple[i + 1:]), _add(opp, [card]), rest, favor)
                for i, card in enumerate(triple)
            )
            consider(worst, {"action": "gift", "cards": triple})
    if "competition" not in used:
        for quad in _combinations(hand, 4):
            rest = _rest(hand, quad)
            splits = (
                ([quad[0], quad[1]], [quad[2], quad[3]]),
                ([quad[0], quad[2]], [quad[1], quad[3]]),
                ([quad[0], quad[3]], [quad[1], quad[2]]),
            )
            for first, second in splits:
                worst = min(
                    _evaluate(_add(me, second), _add(opp, first), rest, favor),
                    _evaluate(_add(me, first), _add(opp, second), rest, favor),
                )
                consider(worst, {"action": "competition", "groups": [first, second]})
    action = {k: v for k, v in best.items() if k != "score"}
    return action


def _combinations(items: list[int], size: int) -> list[list[int]]:
    seen = set()
    result = []
    n = len(items)
    for indices in _index_combos(n, size):
        cards = [items[i] for i in indices]
        key = tuple(sorted(cards))
        if key not in seen:
            seen.add(key)
            result.append(cards)
    return result


def _index_combos(n: int, size: int, start: int = 0, current=()) -> list[tuple[int, ...]]:
    if len(current) == size:
        return [current]
    out: list[tuple[int, ...]] = []
    for i in range(start, n):
        out.extend(_index_combos(n, size, i + 1, current + (i,)))
    return out


def _choose_offer(state: dict, offer: dict) -> int:
    view = _view(state)
    me, opp, favor, hand = view["me"], view["opp"], view["favor"], _counts(view["hand"])
    if offer["kind"] == "gift":
        cards = offer["cards"]
        best, best_score = 0, -math.inf
        for idx, card in enumerate(cards):
            others = [c for k, c in enumerate(cards) if k != idx]
            score = _evaluate(_add(me, [card]), _add(opp, others), hand, favor)
            if score > best_score:
                best_score, best = score, idx
        return best
    groups = offer["groups"]
    s0 = _evaluate(_add(me, groups[0]), _add(opp, groups[1]), hand, favor)
    s1 = _evaluate(_add(me, groups[1]), _add(opp, groups[0]), hand, favor)
    return 1 if s1 > s0 else 0


if __name__ == "__main__":
    serve("claude_ai", "1.0", lambda s: _choose_action(_view(s)), _choose_offer)
