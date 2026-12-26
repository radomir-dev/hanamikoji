"""Command line entry point for the BGA log review viewer and evaluator."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from . import load_log, resolve_player
from .bga_index import BgaLogError
from .server import make_server


def viewer_main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Read-only review of a raw BGA Hanamikoji log")
    parser.add_argument("log", type=Path, help="path to BGA .logs JSON file")
    parser.add_argument("--player", help="player name or id to focus (default: first player)")
    parser.add_argument("--eval", dest="eval_path", type=Path,
                        help="evaluation JSON (default: <log>.eval.json if present)")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8770)
    args = parser.parse_args(argv)
    try:
        log = load_log(args.log)
        hero = resolve_player(log, args.player)
        eval_path = args.eval_path
        if eval_path is None:
            sidecar = args.log.with_name(args.log.name + ".eval.json")
            eval_path = sidecar if sidecar.is_file() else None
        evaluation = (
            json.loads(eval_path.read_text(encoding="utf-8")) if eval_path else None
        )
    except (OSError, ValueError, BgaLogError) as exc:
        print(f"review: {exc}", file=sys.stderr)
        return 1
    server = make_server(log, hero, args.host, args.port, evaluation)
    print(f"Hanamikoji review: http://{args.host}:{args.port}/")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0


def main(argv: list[str] | None = None) -> int:
    args = list(sys.argv[1:] if argv is None else argv)
    if args and args[0] == "eval":
        from .eval_cli import main as eval_main
        return eval_main(args[1:])
    return viewer_main(args)


if __name__ == "__main__":
    raise SystemExit(main())
