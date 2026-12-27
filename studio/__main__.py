"""Command line entry point for the unified Hanamikoji app."""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

from review.bga_index import BgaLogError

from .reload import run_reload
from .review import load_review_file
from .server import create_server


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Run the local Hanamikoji debugger and reviewer")
    parser.add_argument("--config", default="bots.json")
    parser.add_argument("--timeout", type=float, default=2.0, help="seconds per bot request")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8791)
    parser.add_argument("--log", type=Path, help="initial BGA .logs JSON file for the reviewer")
    parser.add_argument("--player", help="player name or id to focus in the reviewer")
    parser.add_argument("--eval", dest="eval_path", type=Path, help="evaluation JSON for the reviewer")
    parser.add_argument("--logs-dir", type=Path, help="directory for remembered logs (default: review/logs)")
    parser.add_argument("--reload", action="store_true", help="restart when Python files change")
    args = parser.parse_args(argv)
    if args.reload:
        return run_reload(args)
    review = None
    try:
        if args.log is not None:
            review = load_review_file(args.log, args.player, args.eval_path)
        server = create_server(Path(args.config), args.timeout, args.host, args.port, review, args.logs_dir)
    except (OSError, ValueError, BgaLogError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    host, port = server.server_address[:2]
    print(f"Hanamikoji: http://{host}:{port}/", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.debugger.close_session()
        server.play.close_session()
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
