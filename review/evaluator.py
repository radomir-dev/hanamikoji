"""Monte Carlo evaluation of actual decisions in a reviewed BGA log."""
from __future__ import annotations

import copy
import hashlib
import math
import random

from .sim import finish_playout, legal_actions, legal_choices, sample_game


def _subseed(seed: int, *parts: object) -> int:
    text = ":".join([str(seed), *map(str, parts)])
    digest = hashlib.sha256(text.encode("utf-8")).digest()
    return int.from_bytes(digest[:8], "big")


def action_key(action: dict) -> tuple:
    name = action["action"]
    if name == "secret":
        return (name, action["card"])
    if name in ("trade_off", "gift"):
        return (name, tuple(sorted(action["cards"])))
    return (name, tuple(sorted(tuple(sorted(group)) for group in action["groups"])))


def _chosen_cards(view: dict, kind: str, choice: int) -> list[int]:
    pending = view["pending"]
    if kind == "response":
        if pending["kind"] == "gift":
            return [pending["cards"][choice]]
        return list(pending["groups"][choice])
    return []


def _move_payload(view: dict, kind: str, candidate: object) -> dict:
    if kind == "action":
        return {"action": candidate}
    choice = int(candidate)
    return {"choice": choice, "cards": _chosen_cards(view, kind, choice)}


def _evaluate_candidates(candidates: list, kind: str, hero_seat: int,
                         worlds: list, rollouts: int,
                         decision_seed: int) -> list[list[float]]:
    all_values: list[list[float]] = []
    for candidate in candidates:
        values: list[float] = []
        for world_index, base in enumerate(worlds):
            for repeat in range(rollouts):
                rollout_seed = _subseed(
                    decision_seed, "rollout", world_index, repeat
                )
                game = copy.deepcopy(base)
                game.rng = random.Random(rollout_seed)
                if kind == "action":
                    game.apply_action(hero_seat, candidate)
                else:
                    game.apply_choice(hero_seat, candidate)
                values.append(finish_playout(game, hero_seat, game.rng))
        all_values.append(values)
    return all_values


def _stderr(values: list[float]) -> float:
    if len(values) < 2:
        return 0.0
    mean = sum(values) / len(values)
    variance = sum((value - mean) ** 2 for value in values) / (len(values) - 1)
    return math.sqrt(variance / len(values))


def evaluate_decision(log: dict, step: dict, *, samples: int = 128,
                      rollouts: int = 1, seed: int = 1) -> dict:
    if samples < 1 or rollouts < 1:
        raise ValueError("samples and rollouts must be positive")
    kind = step["kind"]
    if kind not in ("action", "response"):
        raise ValueError(f"not a decision step: {kind}")
    before = step.get("before")
    if before is None:
        raise ValueError("decision step needs a before snapshot")
    hero_id = step["actor"]
    ids = [player["id"] for player in log["players"]]
    hero_seat = ids.index(hero_id)
    view = before["views"][hero_id]
    decision_seed = _subseed(seed, step["index"])
    worlds = [
        sample_game(
            view, hero_seat, ids,
            random.Random(_subseed(decision_seed, "world", world_index)),
        )
        for world_index in range(samples)
    ]
    base = worlds[0]
    if kind == "action":
        candidates = legal_actions(base, hero_seat)
        actual_candidate = step["action"]
        actual_key = action_key(actual_candidate)
        keys = [action_key(candidate) for candidate in candidates]
        actual_index = keys.index(actual_key)
    else:
        candidates = legal_choices(base, hero_seat)
        actual_candidate = step["choice"]
        actual_index = candidates.index(actual_candidate)
    if not candidates:
        raise ValueError("decision has no legal candidates")
    values = _evaluate_candidates(
        candidates, kind, hero_seat, worlds, rollouts, decision_seed
    )
    n = samples * rollouts
    means = [sum(row) / n for row in values]
    average = sum(means) / len(means)
    max_mean = max(means)
    if means[actual_index] >= max_mean - 1e-12:
        best_index = actual_index
    else:
        best_index = max(range(len(candidates)), key=lambda index: means[index])
    actual_values = values[actual_index]
    best_values = values[best_index]
    p_actual = means[actual_index]
    p_best = means[best_index]
    if best_index == actual_index:
        paired_stderr = 0.0
        z_score = 0.0
        verdict = "best"
    else:
        differences = [a - b for a, b in zip(actual_values, best_values)]
        mean_difference = sum(differences) / n
        paired_stderr = _stderr(differences)
        z_score = mean_difference / paired_stderr if paired_stderr > 0 else 0.0
        verdict = "worse" if z_score <= -1.96 else "neutral"
    top_indices = sorted(
        range(len(candidates)), key=lambda index: (-means[index], index)
    )[:5]
    top = [
        {
            "move": _move_payload(view, kind, candidates[index]),
            "win_probability": round(means[index], 4),
        }
        for index in top_indices
    ]
    return {
        "step_index": step["index"],
        "round": step["round"],
        "kind": kind,
        "actor": hero_id,
        "actual_move": _move_payload(view, kind, candidates[actual_index]),
        "best_move": _move_payload(view, kind, candidates[best_index]),
        "actual_win_probability": round(p_actual, 4),
        "best_win_probability": round(p_best, 4),
        "delta_pp": round((p_actual - p_best) * 100.0, 2),
        "average_win_probability": round(average, 4),
        "vs_average_pp": round((p_actual - average) * 100.0, 2),
        "verdict": verdict,
        "actual_stderr_pp": round(_stderr(actual_values) * 100.0, 2),
        "paired_stderr_pp": round(paired_stderr * 100.0, 2),
        "z_score": round(z_score, 2),
        "samples": samples,
        "rollouts": rollouts,
        "candidates": len(candidates),
        "top": top,
        "method": "monte_carlo_random_playout",
    }


def evaluate_log(log: dict, player_id: str, *, samples: int = 128,
                 rollouts: int = 1, seed: int = 1, progress=None) -> dict:
    steps = [
        step for step in log["steps"]
        if step["actor"] == player_id and step["kind"] in ("action", "response")
    ]
    decisions = []
    for position, step in enumerate(steps, start=1):
        if progress is not None:
            progress(position, len(steps), step)
        decisions.append(evaluate_decision(
            log, step, samples=samples, rollouts=rollouts, seed=seed
        ))
    player = next(player for player in log["players"] if player["id"] == player_id)
    return {
        "player": player_id,
        "player_name": player["name"],
        "method": "monte_carlo_random_playout",
        "samples": samples,
        "rollouts": rollouts,
        "seed": seed,
        "decisions": decisions,
    }
