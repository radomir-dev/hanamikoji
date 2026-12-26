"""Command line entry point for the BGA log review viewer and evaluator."""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

from review.bga_index import BgaLogError


def viewer_main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Read-only review of a raw BGA Hanamikoji log")
    parser.add_argument("log", type=Path, help="path to BGA .logs JSON file")
    parser.add_argument("--player", help="player name or id to focus (default: first player)")
    parser.add_argument("--eval", dest="eval_path", type=Path,
                        help="evaluation JSON (default: <log>.eval.json if present)")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8770)
    args = parser.parse_args(argv)
    from studio.review import load_review_file
    from studio.server import create_server
    try:
        review = load_review_file(args.log, args.player, args.eval_path)
        server = create_server(Path("bots.json"), 2.0, args.host, args.port, review)
    except (OSError, ValueError, BgaLogError) as exc:
        print(f"review: {exc}", file=sys.stderr)
        return 1
    print(f"Hanamikoji: http://{args.host}:{args.port}/", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.debugger.close_session()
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
