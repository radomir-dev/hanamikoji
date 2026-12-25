"""One-ply heuristic bot: enumerate legal moves and assume opponent picks greedily."""
from __future__ import annotations

from itertools import combinations

from hanamikoji.botlib import serve

HAND_WEIGHT = 0.05
MOMENTUM = 0.1


def _eval(state: dict, p: int, mine: list[int], theirs: list[int], secret: int | None) -> float:
    values = state["geisha_values"]
    owners = state["geisha_owner"]
    total = 0.0
    for g in range(7):
        diff = mine[g] + (1 if secret == g else 0) - theirs[g]
        v = values[g]
        if diff > 0:
            total += v
        elif diff < 0:
            total -= v
        elif owners[g] == p:
            total += v
        elif owners[g] == 1 - p:
            total -= v
        total += MOMENTUM * v * max(-2, min(2, diff))
    return total


def _keep_values(state: dict, p: int) -> list[float]:
    mine = state["public"][p]
    theirs = state["public"][1 - p]
    secret = state["secret"]
    base = _eval(state, p, mine, theirs, secret)
    keep = []
    for g in range(7):
        bumped = mine[:]
        bumped[g] += 1
        keep.append(_eval(state, p, bumped, theirs, secret) - base)
    return keep


def _hand_score(hand: list[int], keep: list[float]) -> float:
    return HAND_WEIGHT * sum(keep[c] for c in hand)


def _remove_positions(hand: list[int], indices: tuple[int, ...]) -> list[int]:
    skip = set(indices)
    return [card for i, card in enumerate(hand) if i not in skip]


def _add(counts: list[int], cards: list[int]) -> list[int]:
    result = counts[:]
    for card in cards:
        result[card] += 1
    return result


def _competition_groups(hand: list[int], indices: tuple[int, ...], split: int) -> list[list[int]]:
    cards = [hand[i] for i in indices]
    pairs = {
        0: ([cards[0], cards[1]], [cards[2], cards[3]]),
        1: ([cards[0], cards[2]], [cards[1], cards[3]]),
        2: ([cards[0], cards[3]], [cards[1], cards[2]]),
    }
    return list(pairs[split])


def _score_result(
    state: dict, p: int, mine: list[int], theirs: list[int], secret: int | None,
    remaining: list[int], keep: list[float],
) -> float:
    return _eval(state, p, mine, theirs, secret) + _hand_score(remaining, keep)


def _secret_candidates(state, p, mine, theirs, keep):
    hand = state["hand"]
    for card in sorted(set(hand)):
        remaining = hand.copy()
        remaining.remove(card)
        score = _eval(state, p, mine, theirs, card) + _hand_score(remaining, keep)
        yield score, {"action": "secret", "card": card}


def _trade_off_candidates(state, p, mine, theirs, keep):
    hand = state["hand"]
    secret = state["secret"]
    for i, j in combinations(range(len(hand)), 2):
        remaining = _remove_positions(hand, (i, j))
        score = _eval(state, p, mine, theirs, secret) + _hand_score(remaining, keep)
        yield score, {"action": "trade_off", "cards": [hand[i], hand[j]]}


def _gift_candidates(state, p, mine, theirs, keep):
    hand = state["hand"]
    opp = 1 - p
    secret = state["secret"]
    for indices in combinations(range(len(hand)), 3):
        offered = [hand[i] for i in indices]
        chosen = 0
        best_opp = None
        for k, card in enumerate(offered):
            opp_eval = _eval(state, opp, _add(theirs, [card]), mine, None)
            if best_opp is None or opp_eval > best_opp:
                best_opp, chosen = opp_eval, k
        ours = [card for k, card in enumerate(offered) if k != chosen]
        remaining = _remove_positions(hand, indices)
        score = _score_result(
            state, p, _add(mine, ours), _add(theirs, [offered[chosen]]), secret, remaining, keep
        )
        yield score, {"action": "gift", "cards": offered}


def _competition_candidates(state, p, mine, theirs, keep):
    hand = state["hand"]
    opp = 1 - p
    secret = state["secret"]
    for indices in combinations(range(len(hand)), 4):
        remaining = _remove_positions(hand, indices)
        for split in range(3):
            groups = _competition_groups(hand, indices, split)
            options = [
                (_eval(state, opp, _add(theirs, g), mine, None), i)
                for i, g in enumerate(groups)
            ]
            chosen = max(options)[1]
            score = _score_result(
                state, p, _add(mine, groups[1 - chosen]), _add(theirs, groups[chosen]),
                secret, remaining, keep,
            )
            yield score, {"action": "competition", "groups": groups}


def on_action(state: dict) -> dict:
    p = state["player"]
    mine = state["public"][p]
    theirs = state["public"][1 - p]
    keep = _keep_values(state, p)
    builders = {
        "secret": _secret_candidates,
        "trade_off": _trade_off_candidates,
        "gift": _gift_candidates,
        "competition": _competition_candidates,
    }
    best_score = None
    best_action = None
    for name in state["actions_available"]:
        for score, action in builders[name](state, p, mine, theirs, keep):
            if best_score is None or score > best_score:
                best_score, best_action = score, action
    return best_action


def on_offer(state: dict, offer: dict) -> int:
    p = state["player"]
    mine = state["public"][p]
    theirs = state["public"][1 - p]
    secret = state["secret"]
    options = []
    if offer["kind"] == "gift":
        cards = offer["cards"]
        for i in range(3):
            ours = [cards[i]]
            others = [card for j, card in enumerate(cards) if j != i]
            options.append(_eval(state, p, _add(mine, ours), _add(theirs, others), secret))
    else:
        groups = offer["groups"]
        for i in range(2):
            options.append(_eval(state, p, _add(mine, groups[i]), _add(theirs, groups[1 - i]), secret))
    return max(range(len(options)), key=lambda i: options[i])


if __name__ == "__main__":
    serve("greedy", "1.0", on_action, on_offer)
