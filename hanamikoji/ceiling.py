"""Cooperative ceiling of Hanamikoji: both players pick deck, burn and moves.

A round has 21 cards: 1 removed, 4 burned by trade-offs, 8 for each player.
With a free deck any 8/8 split of 16 cards is reachable, so every per-geisha
allocation (a, b) with sum(a) == sum(b) == 8 is a legal round outcome.
Run with `python3 -m hanamikoji.ceiling`.
"""
from __future__ import annotations

import itertools
from functools import lru_cache

from .cards import CARD_COUNTS


@lru_cache(maxsize=None)
def round_outcomes() -> frozenset[tuple[int, ...]]:
    ranges = [
        [(a, b) for a in range(n + 1) for b in range(n + 1 - a)]
        for n in CARD_COUNTS
    ]
    return frozenset(
        tuple(0 if a > b else 1 if b > a else -1 for a, b in combo)
        for combo in itertools.product(*ranges)
        if sum(a for a, _ in combo) == 8 and sum(b for _, b in combo) == 8
    )


def score(marks: tuple[int, ...], player: int) -> int:
    return sum(v for v, m in zip(CARD_COUNTS, marks) if m == player)


def geishas(marks: tuple[int, ...], player: int) -> int:
    return sum(1 for m in marks if m == player)


def ended(marks: tuple[int, ...]) -> bool:
    return any(geishas(marks, p) >= 4 or score(marks, p) >= 11 for p in (0, 1))


def next_marks(marks: tuple[int, ...], out: tuple[int, ...]) -> tuple[int, ...]:
    return tuple(o if o != -1 else m for o, m in zip(out, marks))


def ceilings() -> dict[str, object]:
    outcomes = round_outcomes()
    frontier = {(-1,) * 7}
    seen = set(frontier)
    terminal: dict[tuple[int, ...], int] = {}
    rounds = 0
    while frontier:
        rounds += 1
        nxt: set[tuple[int, ...]] = set()
        for marks in frontier:
            for out in outcomes:
                new = next_marks(marks, out)
                if ended(new):
                    terminal.setdefault(new, rounds)
                elif new not in seen:
                    seen.add(new)
                    nxt.add(new)
        frontier = nxt
    best_points = max(terminal, key=lambda m: max(score(m, 0), score(m, 1)))
    best_geishas = max(terminal, key=lambda m: max(geishas(m, 0), geishas(m, 1)))
    return {
        "rounds": max(terminal.values()),
        "states": len(seen),
        "terminals": len(terminal),
        "points": (best_points, [score(best_points, p) for p in (0, 1)],
                   [geishas(best_points, p) for p in (0, 1)], terminal[best_points]),
        "geishas": (best_geishas, [score(best_geishas, p) for p in (0, 1)],
                    [geishas(best_geishas, p) for p in (0, 1)], terminal[best_geishas]),
    }


if __name__ == "__main__":
    result = ceilings()
    print(f"round outcomes: {len(round_outcomes())}, states: {result['states']}, "
          f"terminals: {result['terminals']}, latest end round: {result['rounds']}")
    for key in ("points", "geishas"):
        marks, points, counts, rnd = result[key]
        print(f"{key}: marks={marks} points={points} geishas={counts} round={rnd}")
