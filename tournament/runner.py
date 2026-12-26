"""Round-robin tournament runner."""
from __future__ import annotations

import csv
import itertools
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from hanamikoji import rules
from hanamikoji.match import FORFEIT, play_match
from hanamikoji.replay import write_replay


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


def _schedule(bots: list[dict], games_per_pair: int, seed: int) -> list[tuple]:
    schedule = []
    game_index = 0
    for first, second in itertools.combinations(bots, 2):
        for game_no in range(games_per_pair):
            seats = [first, second] if game_no % 2 == 0 else [second, first]
            schedule.append((game_index, seats, seed + game_index))
            game_index += 1
    return schedule


def run_tournament(
    bots: list[dict],
    games_per_pair: int,
    seed: int,
    timeout: float,
    cwd: str,
    out_dir: Path,
    max_rounds: int = rules.MAX_ROUNDS_DEFAULT,
    progress=None,
    jobs: int = 1,
) -> dict:
    if games_per_pair < 1:
        raise ValueError("games per pair must be at least 1")
    if jobs < 1:
        raise ValueError("jobs must be at least 1")
    out_dir.mkdir(parents=True, exist_ok=True)
    replay_dir = out_dir / "replays"
    replay_dir.mkdir(parents=True, exist_ok=True)
    schedule = _schedule(bots, games_per_pair, seed)

    def play(item: tuple) -> tuple[int, dict]:
        game_index, seats, game_seed = item
        result = play_match(seats, game_seed, timeout, cwd, max_rounds)
        replay_path = replay_dir / (
            f"{game_index:03d}_{seats[0]['name']}_vs_{seats[1]['name']}_seed{game_seed}.jsonl"
        )
        write_replay(replay_path, result, max_rounds)
        return game_index, result

    if jobs > 1:
        with ThreadPoolExecutor(max_workers=jobs) as pool:
            outcomes = list(pool.map(play, schedule))
    else:
        outcomes = [play(item) for item in schedule]
    results = [result for _, result in sorted(outcomes, key=lambda item: item[0])]
    standings = {bot["name"]: _empty_row(bot["name"]) for bot in bots}
    for result in results:
        _record(standings, result)
        if progress is not None:
            progress(result)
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
