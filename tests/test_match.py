import json
import tempfile
import unittest
from pathlib import Path

from hanamikoji.match import play_match
from hanamikoji.replay import load_replay, replay_moves
from hanamikoji.registry import load_registry
from tournament.runner import run_tournament

ROOT = Path(__file__).resolve().parent.parent


class MatchTest(unittest.TestCase):
    def test_greedy_vs_random(self):
        registry = {entry["name"]: entry for entry in load_registry(ROOT / "bots.json")}
        result = play_match([registry["greedy"], registry["random"]], 1, 5.0, str(ROOT))
        self.assertEqual(result["reason"], "normal")
        self.assertIn(result["winner_seat"], (-1, 0, 1))
        self.assertGreater(len(result["moves"]), 0)

    def test_all_registered_bots_play_legally(self):
        entries = load_registry(ROOT / "bots.json")
        baseline = next(entry for entry in entries if entry["name"] == "random")
        for index, entry in enumerate(entries):
            if entry["name"] == "random":
                continue
            result = play_match([baseline, entry], 20 + index, 10.0, str(ROOT), max_rounds=30)
            self.assertEqual(result["reason"], "normal", f"{entry['name']}: {result['detail']}")

    def test_missing_bot_is_forfeit(self):
        registry = {entry["name"]: entry for entry in load_registry(ROOT / "bots.json")}
        bad = {"name": "missing", "command": ["definitely-not-a-real-binary-xyz"]}
        result = play_match([bad, registry["greedy"]], 1, 1.0, str(ROOT))
        self.assertEqual(result["reason"], "forfeit")
        self.assertEqual(result["winner_seat"], 1)

    def test_timeout_is_forfeit(self):
        registry = {entry["name"]: entry for entry in load_registry(ROOT / "bots.json")}
        script = (
            "import json, sys, time; "
            "print(json.dumps({'name': 'slow', 'version': '1'}), flush=True); "
            "sys.stdin.readline(); time.sleep(5)"
        )
        slow = {"name": "slow", "command": ["python3", "-c", script]}
        result = play_match([slow, registry["greedy"]], 1, 0.2, str(ROOT))
        self.assertEqual(result["reason"], "forfeit")
        self.assertEqual(result["winner_seat"], 1)

    def test_parallel_matches_sequential(self):
        registry = {entry["name"]: entry for entry in load_registry(ROOT / "bots.json")}
        bots = [registry["greedy"], registry["random"], registry["high_sum"]]
        with tempfile.TemporaryDirectory() as tmp:
            sequential = run_tournament(bots, 2, 30, 5.0, str(ROOT), Path(tmp) / "seq", jobs=1)
            parallel = run_tournament(bots, 2, 30, 5.0, str(ROOT), Path(tmp) / "par", jobs=3)
            self.assertEqual(
                {row["name"] for row in sequential["standings"]},
                {row["name"] for row in parallel["standings"]},
            )
            self.assertEqual(len(parallel["results"]), 6)
            self.assertTrue(all(r["reason"] == "normal" for r in parallel["results"]))
            self.assertEqual(
                sorted(p.name for p in (Path(tmp) / "seq" / "replays").glob("*.jsonl")),
                sorted(p.name for p in (Path(tmp) / "par" / "replays").glob("*.jsonl")),
            )

    def test_tournament_outputs_and_replay(self):
        registry = {entry["name"]: entry for entry in load_registry(ROOT / "bots.json")}
        bots = [registry["greedy"], registry["random"]]
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp)
            outcome = run_tournament(bots, 2, 10, 5.0, str(ROOT), out, max_rounds=30)
            self.assertEqual(len(outcome["results"]), 2)
            self.assertTrue((out / "standings.md").exists())
            self.assertTrue((out / "standings.csv").exists())
            self.assertTrue((out / "results.json").exists())
            replays = sorted((out / "replays").glob("*.jsonl"))
            self.assertEqual(len(replays), 2)
            for path in replays:
                header, moves = load_replay(path)
                result_line = json.loads(path.read_text().splitlines()[-1])
                self.assertEqual(result_line["event"], "result")
                if result_line["reason"] == "normal":
                    game = replay_moves(header["seed"], moves, header["max_rounds"])
                    self.assertEqual(game.winner, result_line["winner_seat"])
            saved = json.loads((out / "results.json").read_text())
            self.assertEqual(len(saved), 2)
            self.assertNotIn("moves", saved[0])


if __name__ == "__main__":
    unittest.main()
