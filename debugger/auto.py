"""Automatic resolution of trivial offers and forced hidden actions."""
from __future__ import annotations

from hanamikoji.cards import ACTIONS
from hanamikoji.debug_game import HUMAN

AUTO_ACTION_NOTICE = "Automatycznie wykonano jedyną dostępną akcję przeciwnika."


def settle(game) -> str | None:
    notice = None
    while game.winner is None:
        kind, seat = game.waiting
        if kind == "action" and seat == HUMAN:
            available = sorted(set(ACTIONS) - game.used[HUMAN])
            if len(available) == 1 and available[0] in ("secret", "trade_off"):
                game.apply_hidden_action(HUMAN, available[0])
                notice = AUTO_ACTION_NOTICE
                continue
        break
    return notice
