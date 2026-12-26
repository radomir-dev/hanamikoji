"""Command line entry point for the BGA log review viewer."""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

from . import load_log
from .events import BgaLogError
from .server import make_server


def _resolve_player(log: dict, wanted: str | None) -> str:
    players = log["players"]
    if wanted is None:
        return players[0]["id"]
    for player in players:
        if wanted in (player["id"], player["name"]):
            return player["id"]
    names = ", ".join(player["name"] for player in players)
    raise BgaLogError(f"unknown player {wanted!r}; available: {names}")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Read-only review of a raw BGA Hanamikoji log")
    parser.add_argument("log", type=Path, help="path to BGA .logs JSON file")
    parser.add_argument("--player", help="player name or id to focus (default: first player)")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8770)
    args = parser.parse_args(argv)
    try:
        log = load_log(args.log)
        hero = _resolve_player(log, args.player)
    except (OSError, ValueError, BgaLogError) as exc:
        print(f"review: {exc}", file=sys.stderr)
        return 1
    server = make_server(log, hero, args.host, args.port)
    print(f"Hanamikoji review: http://{args.host}:{args.port}/")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
