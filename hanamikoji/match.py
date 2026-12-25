"""Play a single match between two bot processes."""
from __future__ import annotations

from . import rules
from .protocol import BotError, BotProcess

FORFEIT = "forfeit"
NORMAL = "normal"


def _offer(game: rules.Game) -> dict:
    pending = game.pending
    if pending["kind"] == "gift":
        return {"kind": "gift", "cards": list(pending["cards"])}
    return {
        "kind": "competition",
        "groups": [list(pending["groups"][0]), list(pending["groups"][1])],
    }


def _fail(seat: int, detail: str) -> dict:
    return {"winner_seat": 1 - seat, "reason": FORFEIT, "detail": f"seat {seat}: {detail}"}


def _loop(game: rules.Game, procs: list[BotProcess | None], moves: list[dict]) -> dict:
    while game.winner is None:
        kind, seat = game.waiting
        state = game.view(seat)
        proc = procs[seat]
        if proc is None:
            return _fail(seat, "bot not running")
        try:
            if kind == "action":
                reply = proc.request("choose_action", {"state": state}, "action")
                action = reply.get("action")
                moves.append({"seat": seat, "action": action})
                game.apply_action(seat, action)
            else:
                offer = _offer(game)
                reply = proc.request(
                    "respond_offer", {"state": state, "offer": offer}, "choice"
                )
                choice = reply.get("choice")
                moves.append({"seat": seat, "choice": choice})
                game.apply_choice(seat, choice)
        except BotError as exc:
            return _fail(seat, f"{kind}: {exc}")
        except rules.IllegalMove as exc:
            return _fail(seat, f"illegal {kind}: {exc}")
    return {"winner_seat": game.winner, "reason": NORMAL, "detail": ""}


def play_match(
    bot_specs: list[dict],
    seed: int,
    timeout: float,
    cwd: str,
    max_rounds: int = rules.MAX_ROUNDS_DEFAULT,
) -> dict:
    names = [spec["name"] for spec in bot_specs]
    game = rules.Game(seed, max_rounds)
    moves: list[dict] = []
    procs: list[BotProcess | None] = [None, None]
    outcome: dict | None = None
    for seat, spec in enumerate(bot_specs):
        try:
            proc = BotProcess(spec["name"], spec["command"], cwd, spec.get("timeout", timeout))
            procs[seat] = proc
            proc.start()
        except BotError as exc:
            outcome = _fail(seat, f"handshake: {exc}")
            break
    if outcome is None:
        outcome = _loop(game, procs, moves)
    winner = outcome["winner_seat"]
    result = {
        "seed": seed,
        "bots": names,
        "winner_seat": winner,
        "winner": "draw" if winner == -1 else names[winner],
        "reason": outcome["reason"],
        "detail": outcome["detail"],
        "rounds": game.round + 1,
        "score": [game.score(0), game.score(1)],
        "geishas": [game.geisha_count(0), game.geisha_count(1)],
        "moves": moves,
    }
    for proc in procs:
        if proc is not None:
            proc.finish(
                {
                    "winner_seat": winner,
                    "reason": outcome["reason"],
                    "score": result["score"],
                }
            )
    return result
