"""Build the saved play log, including data needed by the Reviewer."""
from __future__ import annotations

from datetime import UTC, datetime

from .game import BOT, HUMAN


def build_raw_log(
    game,
    bot: dict,
    bot_decisions: list[dict],
    winner: int | None,
    *,
    error: str | None = None,
    opponent: dict | None = None,
) -> dict:
    opponent_name = opponent.get("name", "bot") if opponent is not None else "Ty"
    players = [
        {"id": "bot", "name": bot.get("name", "bot")},
        {"id": "human", "name": opponent_name},
    ]
    rounds = [
        {
            "number": record["number"],
            "move_id": record["number"],
            "time": 0,
            "deal": record["deal"],
            "events": record["events"],
        }
        for record in game.round_records
    ]
    if winner == HUMAN:
        winner_name = "human"
    elif winner == BOT:
        winner_name = "bot"
    else:
        winner_name = "draw"
    return {
        "format": "hanamikoji-play",
        "version": 1,
        "mode": "bots" if opponent is not None else "human",
        "played_at": datetime.now(UTC).isoformat(timespec="seconds"),
        "seed": game.seed,
        "max_rounds": game.max_rounds,
        "bot": bot,
        "opponent": opponent,
        "winner": winner_name,
        "human_won": winner == HUMAN,
        "reason": "normal" if error is None else "error",
        "error": error,
        "score": {"human": game.score(HUMAN), "bot": game.score(BOT)},
        "geishas": {"human": game.geisha_count(HUMAN), "bot": game.geisha_count(BOT)},
        "game_data": {"players": players, "rounds": rounds},
        "bot_decisions": bot_decisions,
    }
