"""Command line entry point for the Monte Carlo decision evaluator."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from . import load_log, resolve_player
from .bga_index import BgaLogError
from .evaluator import evaluate_log

VERDICT_LABELS = {
    "best": "najlepszy",
    "neutral": "niepewny",
    "worse": "oddalił",
}


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Evaluate decisions in a BGA log")
    parser.add_argument("log", type=Path, help="path to BGA .logs JSON file")
    parser.add_argument("--player", help="player name or id to evaluate")
    parser.add_argument("--samples", type=int, default=128, help="hidden worlds per decision")
    parser.add_argument("--rollouts", type=int, default=1, help="playouts per world")
    parser.add_argument("--seed", type=int, default=1)
    parser.add_argument("--out", type=Path, help="output JSON (default: <log>.eval.json)")
    args = parser.parse_args(argv)
    try:
        log = load_log(args.log)
        player = resolve_player(log, args.player)
    except (OSError, ValueError, BgaLogError) as exc:
        print(f"review eval: {exc}", file=sys.stderr)
        return 1
    out = args.out or args.log.with_name(args.log.name + ".eval.json")
    try:
        def progress(position: int, total: int, step: dict) -> None:
            print(
                f"[{position}/{total}] krok {step['index']} (runda {step['round']}, {step['kind']})…",
                file=sys.stderr, flush=True,
            )

        result = evaluate_log(
            log, player, samples=args.samples, rollouts=args.rollouts,
            seed=args.seed, progress=progress,
        )
        out.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    except (OSError, ValueError, BgaLogError) as exc:
        print(f"review eval: {exc}", file=sys.stderr)
        return 1
    print(f"Zapisano: {out}")
    for decision in result["decisions"]:
        label = VERDICT_LABELS[decision["verdict"]]
        print(
            f"  krok {decision['step_index']:>2} ({decision['kind']:<8}) "
            f"{decision['actual_win_probability']:.1%} vs {decision['best_win_probability']:.1%} "
            f"({decision['delta_pp']:+.1f} ± {decision['paired_stderr_pp']:.1f} p.p.) — {label}"
        )
    return 0
