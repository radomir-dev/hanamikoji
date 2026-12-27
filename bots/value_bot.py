"""PIMC bot: sample hidden worlds and score moves with a trained value network."""
from __future__ import annotations

import os
import random
import time
from pathlib import Path

from bots import greedy_bot
from bots.value_features import encode
from bots.value_model import load, predict
from hanamikoji.botlib import serve
from hanamikoji.moves import actions_from_hand, random_action
from hanamikoji.sampling import clone_game, sample_game

MODEL_PATH = Path(__file__).resolve().parent / "models" / "value_v1.npz"
DEFAULT_BUDGET = float(os.environ.get("VB_BUDGET", "5.0"))
TIME_MARGIN = 0.15
ROLLOUT_ACTIONS = 2
MAX_ROLLOUT_STEPS = 200

_weights: dict | None = None


def default_weights() -> dict:
    global _weights
    if _weights is None:
        _weights = load(MODEL_PATH)
    return _weights


def _offer(game) -> dict:
    pending = game.pending
    if pending["kind"] == "gift":
        return {"kind": "gift", "cards": list(pending["cards"])}
    return {
        "kind": "competition",
        "groups": [list(pending["groups"][0]), list(pending["groups"][1])],
    }


def _leaf_value(game, hero: int, weights: dict) -> float:
    if game.winner is not None:
        if game.winner == -1:
            return 0.5
        return 1.0 if game.winner == hero else 0.0
    own = float(predict(weights, encode(game.view(hero))[None, :])[0])
    other = float(predict(weights, encode(game.view(1 - hero))[None, :])[0])
    return 0.5 * (own + 1.0 - other)


CUTOFF = int(os.environ.get("VB_CUTOFF", "-1"))


def _rollout_value(game, hero: int, weights: dict, end_round: int, rng: random.Random) -> float:
    actions = 0
    for _ in range(MAX_ROLLOUT_STEPS):
        if game.winner is not None or game.round != end_round:
            return _leaf_value(game, hero, weights)
        if CUTOFF >= 0 and actions >= CUTOFF and game.pending is None:
            return _leaf_value(game, hero, weights)
        if game.pending is not None:
            chooser = game.waiting[1]
            game.apply_choice(chooser, greedy_bot.on_offer(game.view(chooser), _offer(game)))
            continue
        if actions >= ROLLOUT_ACTIONS:
            return _leaf_value(game, hero, weights)
        seat = game.waiting[1]
        game.apply_action(seat, random_action(game, seat, rng))
        actions += 1
    return _leaf_value(game, hero, weights)


def _candidate_value(world, hero: int, candidate, choose: bool, weights: dict, rng) -> float:
    end_round = world.round
    game = clone_game(world)
    if choose:
        game.apply_choice(hero, candidate)
    else:
        game.apply_action(hero, candidate)
    return _rollout_value(game, hero, weights, end_round, rng)


def _mean(totals: list[float], counts: list[int], index: int) -> float:
    return totals[index] / counts[index] if counts[index] else -1.0


def _ranked(totals: list[float], counts: list[int]) -> list[int]:
    indices = [i for i in range(len(counts)) if counts[i] > 0]
    indices.sort(key=lambda i: -_mean(totals, counts, i))
    return indices


def _search(state, offer, candidates, choose: bool, weights, budget: float, rng) -> object:
    if len(candidates) == 1:
        return candidates[0]
    deadline = time.monotonic() + max(0.0, budget - min(TIME_MARGIN, budget * 0.1))
    totals = [0.0] * len(candidates)
    counts = [0] * len(candidates)
    hero = int(state["player"])
    keep = int(os.environ.get("VB_PRUNE", "0"))
    active = list(range(len(candidates)))
    samples = 0
    while time.monotonic() < deadline:
        world = sample_game(state, offer, rng)
        for index in active:
            totals[index] += _candidate_value(world, hero, candidates[index], choose, weights, rng)
            counts[index] += 1
            if time.monotonic() >= deadline:
                break
        samples += 1
        if keep and samples == 8 and len(active) > keep:
            ranked = _ranked(totals, counts)
            chosen = []
            kinds = set()
            for index in ranked:
                kind = "offer" if choose else candidates[index]["action"]
                if kind not in kinds:
                    kinds.add(kind)
                    chosen.append(index)
            for index in ranked:
                if len(chosen) >= keep:
                    break
                if index not in chosen:
                    chosen.append(index)
            active = chosen[:keep]
    ranked = [i for i in _ranked(totals, counts) if i in set(active)]
    return candidates[ranked[0]] if ranked else candidates[0]


def choose_action(state: dict, weights: dict | None = None, budget: float = DEFAULT_BUDGET,
                  rng: random.Random | None = None) -> dict:
    candidates = actions_from_hand(state["hand"], state["actions_available"])
    if not candidates:
        raise ValueError("no legal actions in state")
    model = weights if weights is not None else default_weights()
    generator = rng if rng is not None else random.Random()
    return _search(state, None, candidates, False, model, budget, generator)


def choose_offer(state: dict, offer: dict, weights: dict | None = None,
                 budget: float = DEFAULT_BUDGET, rng: random.Random | None = None) -> int:
    candidates = list(range(3)) if offer["kind"] == "gift" else [0, 1]
    model = weights if weights is not None else default_weights()
    generator = rng if rng is not None else random.Random()
    return _search(state, offer, candidates, True, model, budget, generator)


def on_action(state: dict) -> dict:
    return choose_action(state)


def on_offer(state: dict, offer: dict) -> int:
    return choose_offer(state, offer)


if __name__ == "__main__":
    serve("value_pimc", "1.0", on_action, on_offer)
