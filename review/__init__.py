"""Read-only review of raw BGA Hanamikoji logs."""
from __future__ import annotations

import json
from pathlib import Path

from .events import BgaLogError, extract_game
from .replay import build_log


def is_play_log(payload: object) -> bool:
    return (
        isinstance(payload, dict)
        and payload.get("format") == "hanamikoji-play"
        and isinstance(payload.get("game_data"), dict)
    )


def log_from_raw(payload: object) -> dict:
    if is_play_log(payload):
        try:
            return build_log(payload["game_data"])
        except BgaLogError:
            raise
        except (KeyError, TypeError, ValueError) as exc:
            raise BgaLogError(f"invalid play log: {exc}") from exc
    return build_log(extract_game(payload))


def load_log(path: str | Path) -> dict:
    payload = json.loads(Path(path).read_text(encoding="utf-8"))
    return log_from_raw(payload)


def resolve_player(log: dict, wanted: str | None) -> str:
    players = log["players"]
    if wanted is None:
        return players[0]["id"]
    for player in players:
        if wanted in (player["id"], player["name"]):
            return player["id"]
    names = ", ".join(player["name"] for player in players)
    raise BgaLogError(f"unknown player {wanted!r}; available: {names}")
