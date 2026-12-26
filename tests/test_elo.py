import random
import tempfile
import unittest
from pathlib import Path

from tournament.elo import expected_score, load_games, main, rank


def game(first, second, winner_seat, reason="normal"):
    return {"bots": [first, second], "winner_seat": winner_seat, "reason": reason}


def simulate(strengths, per_pair, seed=1):
    rng = random.Random(seed)
    names = sorted(strengths)
    games = []
    for i, a in enumerate(names):
        for b in names[i + 1:]:
            for n in range(per_pair):
                p = expected_score(strengths[a], strengths[b])
                a_wins = rng.random() < p
                seats = [a, b] if n % 2 == 0 else [b, a]
                winner = a if a_wins else b
                games.append(game(seats[0], seats[1], seats.index(winner)))
    return games


class EloTest(unittest.TestCase):
    def test_equal_bots_get_equal_ratings(self):
        games = [game("a", "b", n % 2) for n in range(20)]
        rows = {row["name"]: row for row in rank(games, reps=0)}
        self.assertAlmostEqual(rows["a"]["elo"], rows["b"]["elo"], places=3)

    def test_recovers_ordering_and_gaps(self):
        truth = {"a": 1700.0, "b": 1500.0, "c": 1300.0}
        rows = rank(simulate(truth, 300), reps=0)
        self.assertEqual([row["name"] for row in rows], ["a", "b", "c"])
        got = {row["name"]: row["elo"] for row in rows}
        self.assertAlmostEqual(got["a"] - got["b"], 200, delta=40)
        self.assertAlmostEqual(got["b"] - got["c"], 200, delta=40)

    def test_unbeaten_bot_stays_finite(self):
        games = [game("a", "b", 0 if n % 2 == 0 else 1) for n in range(10)]
        rows = rank(games, reps=0)
        self.assertEqual(rows[0]["name"], "a")
        self.assertLess(rows[0]["elo"], 3000)

    def test_draws_count_half_and_forfeits_are_recorded(self):
        games = [game("a", "b", -1), game("a", "b", 0, "forfeit"), game("b", "a", 0)]
        rows = {row["name"]: row for row in rank(games, reps=0)}
        self.assertEqual((rows["a"]["wins"], rows["a"]["draws"], rows["a"]["losses"]), (1, 1, 1))
        self.assertEqual(rows["b"]["forfeits"], 1)

    def test_confidence_interval_brackets_rating_and_narrows(self):
        truth = {"a": 1600.0, "b": 1400.0}
        small = rank(simulate(truth, 20), reps=50)[0]
        large = rank(simulate(truth, 400), reps=50)[0]
        for row in (small, large):
            self.assertLessEqual(row["low"], row["elo"])
            self.assertGreaterEqual(row["high"], row["elo"])
        self.assertLess(large["high"] - large["low"], small["high"] - small["low"])

    def test_cli_reads_several_result_files_and_writes_outputs(self):
        import json

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for index in range(2):
                directory = root / f"batch{index}"
                directory.mkdir()
                (directory / "results.json").write_text(json.dumps(simulate({"a": 1600.0, "b": 1400.0}, 10, index)))
            out = root / "out"
            code = main([str(root / "batch0"), str(root / "batch1"), "--out", str(out), "--bootstrap", "10"])
            self.assertEqual(code, 0)
            self.assertEqual(len(load_games([root / "batch0", root / "batch1"])), 20)
            self.assertTrue((out / "elo.md").exists())
            self.assertTrue((out / "elo.csv").exists())


if __name__ == "__main__":
    unittest.main()
