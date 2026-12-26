"""JSON snapshot of a debug session for the web UI."""
from __future__ import annotations

import copy

from hanamikoji.cards import ACTIONS, GEISHA_VALUES
from hanamikoji.debug_game import BOT, HUMAN, summarize_box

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


def _box_state(game, phase: str) -> dict:
    if game.box_info is not None and phase in ("setup", "game_over"):
        return copy.deepcopy(game.box_info)
    return summarize_box(game.hands[HUMAN])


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
