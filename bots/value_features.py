"""Feature encoding of a protocol player_view for the value network."""
from __future__ import annotations

import numpy as np

from hanamikoji.cards import ACTIONS

GEISHAS = 7
PER_GEISHA = 9
GLOBAL = 22
FEATURE_DIM = GEISHAS * PER_GEISHA + GLOBAL


def _geisha_features(view: dict, hero: int) -> list[float]:
    opp = 1 - hero
    hand = view["hand"]
    secret = view["secret"]
    discards = view["discards"]
    features: list[float] = []
    for g in range(GEISHAS):
        features.extend(
            [
                float(view["public"][hero][g]),
                float(view["public"][opp][g]),
                float(hand.count(g)),
                1.0 if secret == g else 0.0,
                float(discards.count(g)),
                float(view["unseen_counts"][g]),
                1.0 if view["geisha_owner"][g] == hero else 0.0,
                1.0 if view["geisha_owner"][g] == opp else 0.0,
                float(view["geisha_values"][g]) / 5.0,
            ]
        )
    return features


def _global_features(view: dict, hero: int) -> list[float]:
    opp = 1 - hero
    owners = view["geisha_owner"]
    scores = view["score"]
    features = [
        view["round"] / 3.0,
        view["turns_taken"] / 8.0,
        scores[hero] / 20.0,
        scores[opp] / 20.0,
        owners.count(hero) / 7.0,
        owners.count(opp) / 7.0,
        1.0 if view["first_player"] == hero else 0.0,
        1.0 if view["active_player"] == hero else 0.0,
        view["draw_pile_remaining"] / 12.0,
        len(view["hand"]) / 8.0,
    ]
    available = view["actions_available"]
    used = view["actions_used"]
    for action in ACTIONS:
        features.append(1.0 if action in available else 0.0)
    for action in ACTIONS:
        features.append(1.0 if action in used[hero] else 0.0)
    for action in ACTIONS:
        features.append(1.0 if action in used[opp] else 0.0)
    return features


def encode(view: dict) -> np.ndarray:
    hero = int(view["player"])
    values = _geisha_features(view, hero) + _global_features(view, hero)
    if len(values) != FEATURE_DIM:
        raise ValueError(f"feature length {len(values)} != {FEATURE_DIM}")
    return np.asarray(values, dtype=np.float32)
