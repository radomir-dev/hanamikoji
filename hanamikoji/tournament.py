"""Round-robin tournament runner and CLI."""
from __future__ import annotations

import argparse
import csv
import itertools
import json
import sys
from pathlib import Path

from . import rules
from .match import FORFEIT, play_match


def load_registry(path: Path) -> list[dict]:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise ValueError(f"cannot read bot registry {path}: {exc}") from exc
    if not isinstance(data, list):
        raise ValueError("bot registry must be a list")
    seen: set[str] = set()
    for entry in data:
        if not isinstance(entry, dict) or not isinstance(entry.get("name"), str):
            raise ValueError("every bot entry needs a string name")
        if entry["name"] in seen:
            raise ValueError(f"duplicate bot name: {entry['name']}")
        seen.add(entry["name"])
        command = entry.get("command")
        if not isinstance(command, list) or not command or not all(isinstance(x, str) for x in command):
            raise ValueError(f"bot {entry['name']} needs a command list")
    return data


def select_bots(registry: list[dict], names: list[str] | None) -> list[dict]:
    if not names:
        return registry
    by_name = {entry["name"]: entry for entry in registry}
    missing = [name for name in names if name not in by_name]
    if missing:
        raise ValueError(f"unknown bots: {', '.join(missing)}")
    return [by_name[name] for name in names]


def _empty_row(name: str) -> dict:
    return {"name": name, "wins": 0, "draws": 0, "losses": 0, "forfeits": 0, "points": 0.0}


def _record(standings: dict[str, dict], result: dict) -> None:
    seats = result["bots"]
    winner = result["winner_seat"]
    if winner == -1:
        for name in seats:
            standings[name]["draws"] += 1
            standings[name]["points"] += 0.5
        return
    loser = 1 - winner
    standings[seats[winner]]["wins"] += 1
    standings[seats[winner]]["points"] += 1.0
    standings[seats[loser]]["losses"] += 1
    if result["reason"] == FORFEIT:
        standings[seats[loser]]["forfeits"] += 1


def _write_replay(path: Path, result: dict, max_rounds: int) -> None:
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


def _sort_standings(standings: dict[str, dict]) -> list[dict]:
    return sorted(standings.values(), key=lambda row: (-row["points"], -row["wins"], row["name"]))


def standings_markdown(rows: list[dict]) -> str:
    lines = ["| # | bot | pts | W | D | L | forfeits |", "|---|-----|-----|---|---|---|----------|"]
    for rank, row in enumerate(rows, start=1):
        lines.append(
            f"| {rank} | {row['name']} | {row['points']:g} | {row['wins']} | "
            f"{row['draws']} | {row['losses']} | {row['forfeits']} |"
        )
    return "\n".join(lines)


def run_tournament(
    bots: list[dict],
    games_per_pair: int,
    seed: int,
    timeout: float,
    cwd: str,
    out_dir: Path,
    max_rounds: int = rules.MAX_ROUNDS_DEFAULT,
    progress=None,
) -> dict:
    if games_per_pair < 1:
        raise ValueError("games per pair must be at least 1")
    standings = {bot["name"]: _empty_row(bot["name"]) for bot in bots}
    replay_dir = out_dir / "replays"
    replay_dir.mkdir(parents=True, exist_ok=True)
    results = []
    game_index = 0
    for first, second in itertools.combinations(bots, 2):
        for game_no in range(games_per_pair):
            seats = [first, second] if game_no % 2 == 0 else [second, first]
            game_seed = seed + game_index
            result = play_match(seats, game_seed, timeout, cwd, max_rounds)
            results.append(result)
            _record(standings, result)
            replay_path = replay_dir / (
                f"{game_index:03d}_{seats[0]['name']}_vs_{seats[1]['name']}_seed{game_seed}.jsonl"
            )
            _write_replay(replay_path, result, max_rounds)
            if progress is not None:
                progress(result)
            game_index += 1
    rows = _sort_standings(standings)
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "standings.md").write_text(standings_markdown(rows) + "\n", encoding="utf-8")
    with (out_dir / "standings.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=["name", "points", "wins", "draws", "losses", "forfeits"])
        writer.writeheader()
        writer.writerows(rows)
    summaries = [{k: v for k, v in result.items() if k != "moves"} for result in results]
    (out_dir / "results.json").write_text(json.dumps(summaries, indent=2) + "\n", encoding="utf-8")
    return {"standings": rows, "results": results}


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
    parser.add_argument("--out", default="results/latest")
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
        )
    except ValueError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2
    print(standings_markdown(outcome["standings"]))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
