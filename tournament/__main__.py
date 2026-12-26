"""Round-robin tournament CLI."""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

from hanamikoji import rules
from hanamikoji.match import FORFEIT
from hanamikoji.registry import load_registry, select_bots

from .runner import run_tournament, standings_markdown


def _print_progress(result: dict) -> None:
    winner = result["winner"]
    reason = "" if result["reason"] != FORFEIT else f" ({result['reason']}: {result['detail']})"
    print(
        f"seed={result['seed']} {result['bots'][0]} vs {result['bots'][1]}: "
        f"winner={winner} score={result['score']} rounds={result['rounds']}{reason}",
        file=sys.stderr,
    )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Run a Hanamikoji round-robin tournament")
    parser.add_argument("--config", default="bots.json")
    parser.add_argument("--bots", help="comma-separated bot names to include")
    parser.add_argument("--games", type=int, default=2, help="games per pairing")
    parser.add_argument("--seed", type=int, default=1)
    parser.add_argument("--timeout", type=float, default=2.0, help="seconds per bot request")
    parser.add_argument("--max-rounds", type=int, default=rules.MAX_ROUNDS_DEFAULT)
    parser.add_argument("--out", default="tournament/results/latest")
    parser.add_argument("--jobs", type=int, default=1, help="parallel games")
    parser.add_argument("--quiet", action="store_true")
    args = parser.parse_args(argv)
    config_path = Path(args.config).resolve()
    try:
        registry = load_registry(config_path)
        names = [name for name in args.bots.split(",") if name] if args.bots else None
        bots = select_bots(registry, names)
        if len(bots) < 2:
            raise ValueError("need at least two bots")
        outcome = run_tournament(
            bots,
            args.games,
            args.seed,
            args.timeout,
            str(config_path.parent),
            Path(args.out),
            args.max_rounds,
            progress=None if args.quiet else _print_progress,
            jobs=args.jobs,
        )
    except ValueError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2
    print(standings_markdown(outcome["standings"]))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
