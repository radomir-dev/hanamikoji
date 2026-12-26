"""Elo-scale ratings for bots from many tournament results (Bradley-Terry fit)."""
from __future__ import annotations

import argparse
import csv
import json
import math
import random
import sys
from collections import defaultdict
from pathlib import Path

CENTER = 1500.0
SCALE = 400.0
PRIOR_GAMES = 2  # virtual games against a CENTER-rated opponent, half won
ITERATIONS = 500
BOOTSTRAPS = 200


def load_games(dirs: list[Path]) -> list[dict]:
    games = []
    for directory in dirs:
        path = directory / "results.json" if directory.is_dir() else directory
        games.extend(json.loads(path.read_text(encoding="utf-8")))
    return games


def _score(game: dict) -> tuple[str, str, float]:
    first, second = game["bots"]
    winner = game["winner_seat"]
    return first, second, 0.5 if winner == -1 else (1.0 if winner == 0 else 0.0)


def _pairs(games: list[dict]) -> dict[tuple[str, str], list[float]]:
    pairs: dict[tuple[str, str], list[float]] = defaultdict(list)
    for game in games:
        first, second, score = _score(game)
        key = (first, second) if first < second else (second, first)
        pairs[key].append(score if first < second else 1.0 - score)
    return pairs


def fit(pairs: dict[tuple[str, str], list[float]], names: list[str]) -> dict[str, float]:
    wins = {name: PRIOR_GAMES / 2 for name in names}
    counts: dict[str, dict[str, float]] = {name: {"": float(PRIOR_GAMES)} for name in names}
    for (a, b), scores in pairs.items():
        total = sum(scores)
        wins[a] += total
        wins[b] += len(scores) - total
        counts[a][b] = float(len(scores))
        counts[b][a] = float(len(scores))
    strength = {name: 1.0 for name in names}
    for _ in range(ITERATIONS):
        updated = {}
        for name in names:
            denom = sum(
                n / (strength[name] + (1.0 if other == "" else strength[other]))
                for other, n in counts[name].items()
            )
            updated[name] = wins[name] / denom
        strength = updated
    return {name: CENTER + SCALE * math.log10(strength[name]) for name in names}


def _bootstrap(pairs: dict, names: list[str], reps: int, rng: random.Random) -> dict[str, tuple[float, float]]:
    samples: dict[str, list[float]] = {name: [] for name in names}
    for _ in range(reps):
        resampled = {key: rng.choices(scores, k=len(scores)) for key, scores in pairs.items()}
        for name, rating in fit(resampled, names).items():
            samples[name].append(rating)
    bounds = {}
    for name, values in samples.items():
        values.sort()
        bounds[name] = (values[int(0.025 * (reps - 1))], values[int(math.ceil(0.975 * (reps - 1)))])
    return bounds


def _record(games: list[dict], names: list[str]) -> dict[str, dict]:
    rows = {name: {"games": 0, "wins": 0, "draws": 0, "losses": 0, "forfeits": 0} for name in names}
    for game in games:
        first, second, score = _score(game)
        for name, own in ((first, score), (second, 1.0 - score)):
            row = rows[name]
            row["games"] += 1
            row["wins" if own == 1.0 else "draws" if own == 0.5 else "losses"] += 1
        if game["reason"] == "forfeit":
            rows[game["bots"][1 - game["winner_seat"]]]["forfeits"] += 1
    return rows


def rank(games: list[dict], reps: int = BOOTSTRAPS, seed: int = 1) -> list[dict]:
    if not games:
        raise ValueError("no games")
    names = sorted({name for game in games for name in game["bots"]})
    pairs = _pairs(games)
    ratings = fit(pairs, names)
    bounds = _bootstrap(pairs, names, reps, random.Random(seed)) if reps > 0 else {}
    record = _record(games, names)
    rows = []
    for name in names:
        low, high = bounds.get(name, (ratings[name], ratings[name]))
        rows.append({"name": name, "elo": ratings[name], "low": low, "high": high, **record[name]})
    return sorted(rows, key=lambda row: -row["elo"])


def expected_score(rating_a: float, rating_b: float) -> float:
    return 1.0 / (1.0 + 10 ** ((rating_b - rating_a) / SCALE))


def elo_markdown(rows: list[dict]) -> str:
    lines = ["| # | bot | Elo | 95% CI | games | W | D | L | forfeits |", "|---|-----|-----|--------|-------|---|---|---|----------|"]
    for index, row in enumerate(rows, start=1):
        lines.append(
            f"| {index} | {row['name']} | {row['elo']:.0f} | {row['low']:.0f}–{row['high']:.0f} | "
            f"{row['games']} | {row['wins']} | {row['draws']} | {row['losses']} | {row['forfeits']} |"
        )
    return "\n".join(lines)


def write_outputs(rows: list[dict], out_dir: Path) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "elo.md").write_text(elo_markdown(rows) + "\n", encoding="utf-8")
    (out_dir / "elo.json").write_text(json.dumps(rows, indent=2) + "\n", encoding="utf-8")
    with (out_dir / "elo.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Compute Elo ratings from tournament results")
    parser.add_argument("results", nargs="+", type=Path, help="result directories or results.json files")
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--bootstrap", type=int, default=BOOTSTRAPS)
    args = parser.parse_args(argv)
    try:
        rows = rank(load_games(args.results), args.bootstrap)
    except (ValueError, OSError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2
    write_outputs(rows, args.out)
    print(elo_markdown(rows))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
