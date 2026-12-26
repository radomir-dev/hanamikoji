"""JSON snapshot of a debug session for the web UI."""
from __future__ import annotations

import copy

from hanamikoji.cards import ACTIONS, GEISHA_VALUES
from hanamikoji.debug_game import BOT, HUMAN, card_counts

from .hidden import deck_remaining, hidden_stats


def offer_payload(pending: dict | None) -> dict | None:
    if pending is None:
        return None
    if pending["kind"] == "gift":
        return {
            "kind": "gift",
            "cards": list(pending["cards"]),
            "active": "human" if pending["active"] == HUMAN else "bot",
        }
    return {
        "kind": "competition",
        "groups": [list(group) for group in pending["groups"]],
        "active": "human" if pending["active"] == HUMAN else "bot",
    }


def _active_player(game) -> int | None:
    if game.winner is not None or game.waiting[0] in ("setup", "reveal"):
        return None
    return game.first_player ^ (game.turns_taken % 2)


ACTION_CARD_COSTS = {"secret": 1, "trade_off": 2, "gift": 3, "competition": 4}


def _opponent_hand_count(game, phase: str) -> int:
    played = [entry for entry in game.history if entry["seat"] == HUMAN]
    draws = len(played) + (1 if phase == "human_action" else 0)
    spent = sum(ACTION_CARD_COSTS[entry["action"]] for entry in played)
    return 6 + draws - spent


def _percentages(counts: list[int]) -> list[int]:
    total = sum(counts)
    if total == 0:
        return [0] * len(counts)
    exact = [count * 100 / total for count in counts]
    floors = [int(value) for value in exact]
    remainder = 100 - sum(floors)
    order = sorted(
        range(len(counts)),
        key=lambda g: (exact[g] - floors[g], counts[g], -g),
        reverse=True,
    )
    for g in order[:remainder]:
        floors[g] += 1
    return floors


def _box_view(counts: list[int]) -> dict:
    percentages = _percentages(counts)
    candidates = [
        {"card": g, "percent": percentages[g], "count": counts[g]}
        for g, count in enumerate(counts)
        if count > 0
    ]
    candidates.sort(key=lambda item: (-item["percent"], -item["count"], item["card"]))
    return {
        "total": sum(counts),
        "candidates": candidates,
        "certain": candidates[0]["card"] if len(candidates) == 1 else None,
    }


def _box_state(game, phase: str) -> dict:
    if game.box_info is not None and phase in ("setup", "game_over"):
        counts = game.box_info
    else:
        counts = {
            "bot": game.view(BOT)["unseen_counts"],
            "opponent": card_counts(game.hands[HUMAN]),
        }
    return {"bot": _box_view(counts["bot"]), "opponent": _box_view(counts["opponent"])}


def build_snapshot(
    game,
    *,
    bot: dict,
    phase: str,
    log: list[dict],
    error: str | None,
    timeout: float,
) -> dict:
    return {
        "phase": phase,
        "bot": bot,
        "timeout_s": timeout,
        "round": game.round + 1,
        "first_player": game.first_player,
        "active_player": _active_player(game),
        "turns_taken": game.turns_taken,
        "values": list(GEISHA_VALUES),
        "marks": list(game.marks),
        "score": [game.score(HUMAN), game.score(BOT)],
        "geishas": [game.geisha_count(HUMAN), game.geisha_count(BOT)],
        "public": {"human": list(game.public[HUMAN]), "bot": list(game.public[BOT])},
        "hands": {"human": sorted(game.hands[HUMAN]), "bot": sorted(game.hands[BOT])},
        "hand_counts": {"human": _opponent_hand_count(game, phase), "bot": len(game.hands[BOT])},
        "secrets": {"human": game.secrets[HUMAN], "bot": game.secrets[BOT]},
        "discards": {"human": sorted(game.discards[HUMAN]), "bot": sorted(game.discards[BOT])},
        "unknown": {"secret": bool(game.secret_pending), "trade_off": game.unknown_trade_off},
        "deck_remaining": deck_remaining(game.turns_taken, phase),
        "box": _box_state(game, phase),
        "hidden": hidden_stats(game, phase),
        "used": {"human": sorted(game.used[HUMAN]), "bot": sorted(game.used[BOT])},
        "available_actions": sorted(set(ACTIONS) - game.used[HUMAN]),
        "pending": offer_payload(game.pending),
        "history": copy.deepcopy(game.history),
        "removed": game.removed,
        "winner": game.winner,
        "log": copy.deepcopy(log),
        "error": error,
    }
