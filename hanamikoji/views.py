"""Per-player observation views that hide hidden information."""
from __future__ import annotations

from .cards import ACTIONS, CARD_COUNTS, GEISHA_VALUES


def offered_cards(pending: dict | None) -> list[int]:
    if pending is None:
        return []
    if pending["kind"] == "gift":
        return list(pending["cards"])
    return list(pending["groups"][0]) + list(pending["groups"][1])


def _unseen_counts(game, player: int) -> list[int]:
    unseen = list(CARD_COUNTS)
    for card in game.hands[player]:
        unseen[card] -= 1
    if game.secrets[player] is not None:
        unseen[game.secrets[player]] -= 1
    for card in game.discards[player]:
        unseen[card] -= 1
    for public_counts in game.public:
        for g, count in enumerate(public_counts):
            unseen[g] -= count
    for card in offered_cards(game.pending):
        unseen[card] -= 1
    return unseen


def _round_history(game, player: int) -> list[dict]:
    entries = []
    for entry in game.history:
        item = {**entry}
        if "cards" in item:
            item["cards"] = list(item["cards"])
            if item["seat"] != player and item["action"] in ("secret", "trade_off"):
                item["cards"] = [None] * len(item["cards"])
        if "groups" in item:
            item["groups"] = [list(group) for group in item["groups"]]
        entries.append(item)
    return entries


def player_view(game, player: int) -> dict:
    active = game.first_player ^ (game.turns_taken % 2)
    return {
        "player": player,
        "round": game.round + 1,
        "turns_taken": game.turns_taken,
        "first_player": game.first_player,
        "active_player": active,
        "geisha_values": list(GEISHA_VALUES),
        "geisha_owner": list(game.marks),
        "score": [game.score(0), game.score(1)],
        "hand": list(game.hands[player]),
        "drawn_card": game._drawn if game.waiting == ("action", player) else None,
        "secret": game.secrets[player],
        "discards": sorted(game.discards[player]),
        "public": [list(game.public[0]), list(game.public[1])],
        "actions_used": [sorted(game.used[0]), sorted(game.used[1])],
        "actions_available": sorted(set(ACTIONS) - game.used[player]),
        "draw_pile_remaining": len(game.draw_pile),
        "unseen_counts": _unseen_counts(game, player),
        "round_history": _round_history(game, player),
    }
