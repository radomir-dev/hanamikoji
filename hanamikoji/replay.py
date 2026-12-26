"""Replay a saved match log through the rules engine."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from . import rules


def write_replay(path: Path, result: dict, max_rounds: int) -> None:
    lines = [
        {
            "event": "match",
            "seed": result["seed"],
            "bots": result["bots"],
            "max_rounds": max_rounds,
        }
    ]
    for move in result["moves"]:
        lines.append({"event": "move", **move})
    lines.append(
        {
            "event": "result",
            "winner_seat": result["winner_seat"],
            "reason": result["reason"],
            "detail": result["detail"],
            "rounds": result["rounds"],
            "score": result["score"],
            "geishas": result["geishas"],
        }
    )
    path.write_text("\n".join(json.dumps(line) for line in lines) + "\n", encoding="utf-8")


def load_replay(path: Path) -> tuple[dict, list[dict]]:
    header = None
    moves = []
    for line in path.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        event = json.loads(line)
        if event.get("event") == "match":
            header = event
        elif event.get("event") == "move":
            moves.append({k: v for k, v in event.items() if k != "event"})
    if header is None:
        raise ValueError("replay has no match header")
    return header, moves


def replay_moves(
    seed: int, moves: list[dict], max_rounds: int = rules.MAX_ROUNDS_DEFAULT
) -> rules.Game:
    game = rules.Game(seed, max_rounds)
    for move in moves:
        if game.winner is not None:
            raise rules.IllegalMove("move after game over")
        seat = move["seat"]
        if "action" in move:
            game.apply_action(seat, move["action"])
        elif "choice" in move:
            game.apply_choice(seat, move["choice"])
        else:
            raise rules.IllegalMove(f"unknown move entry: {move}")
    return game


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Replay a Hanamikoji match log")
    parser.add_argument("replay")
    args = parser.parse_args(argv)
    header, moves = load_replay(Path(args.replay))
    try:
        game = replay_moves(header["seed"], moves, header.get("max_rounds", rules.MAX_ROUNDS_DEFAULT))
    except rules.IllegalMove as exc:
        print(f"replay stopped: {exc}", file=sys.stderr)
        return 1
    print(
        json.dumps(
            {
                "seed": header["seed"],
                "bots": header["bots"],
                "winner_seat": game.winner,
                "rounds": game.round + 1,
                "score": [game.score(0), game.score(1)],
                "geishas": [game.geisha_count(0), game.geisha_count(1)],
            }
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
