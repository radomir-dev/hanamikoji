import random
import unittest
from pathlib import Path

from review import load_log
from review.evaluator import evaluate_decision, evaluate_log
from review.server import payload_for
from review.sim import legal_actions, legal_choices, sample_game

ROOT = Path(__file__).resolve().parent.parent
FIXTURE = ROOT / "tests" / "fixtures" / "bga-rematch.logs"
STASZEK = "84939614"


class ReviewEvaluatorTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.log = load_log(FIXTURE)
        cls.ids = [player["id"] for player in cls.log["players"]]
        cls.hero_seat = cls.ids.index(STASZEK)

    def _step(self, index):
        return next(step for step in self.log["steps"] if step["index"] == index)

    def test_sample_game_preserves_hero_knowledge_and_hides_other_hand(self):
        step = self._step(5)
        view = step["before"]["views"][STASZEK]
        game = sample_game(view, self.hero_seat, self.ids, random.Random(7))
        sampled = game.view(self.hero_seat)
        for key in ("hand", "secret", "discards", "public", "unseen_counts",
                    "draw_pile_remaining", "actions_used", "geisha_owner"):
            self.assertEqual(sampled[key], view[key], key)
        other = 1 - self.hero_seat
        self.assertEqual(len(game.hands[other]), view["hand_counts"][other])
        total = (
            sum(sum(public) for public in game.public)
            + sum(len(hand) for hand in game.hands)
            + sum(len(discards) for discards in game.discards)
            + sum(1 for secret in game.secrets if secret is not None)
            + len(game.draw_pile)
            + (1 if game.removed is not None else 0)
        )
        self.assertEqual(total, 21)
        expected_unseen = (
            view["hand_counts"][other]
            + (1 if view["opponent_hidden"]["secret"] else 0)
            + view["opponent_hidden"]["discards"]
            + view["draw_pile_remaining"]
            + 1
        )
        self.assertEqual(sum(view["unseen_counts"]), expected_unseen)

    def test_sample_game_restores_pending_response_state(self):
        step = self._step(3)
        view = step["before"]["views"][STASZEK]
        game = sample_game(view, self.hero_seat, self.ids, random.Random(11))
        self.assertEqual(game.pending["kind"], "gift")
        self.assertEqual(game.waiting, ("choice", self.hero_seat))
        choices = legal_choices(game, self.hero_seat)
        self.assertEqual(choices, [0, 1, 2])
        game.apply_choice(self.hero_seat, step["choice"])
        self.assertIsNone(game.pending)

    def test_legal_actions_include_actual_action(self):
        step = self._step(5)
        view = step["before"]["views"][STASZEK]
        game = sample_game(view, self.hero_seat, self.ids, random.Random(3))
        actions = legal_actions(game, self.hero_seat)
        self.assertIn(step["action"], actions)
        self.assertGreater(len(actions), 100)

    def test_single_legal_action_is_best(self):
        step = self._step(62)
        result = evaluate_decision(self.log, step, samples=8, rollouts=1, seed=2)
        self.assertEqual(result["verdict"], "best")
        self.assertEqual(result["delta_pp"], 0.0)
        self.assertEqual(result["actual_move"], result["best_move"])
        self.assertEqual(result["candidates"], 1)
        self.assertGreaterEqual(result["actual_win_probability"], 0.0)
        self.assertLessEqual(result["actual_win_probability"], 1.0)

    def test_decision_evaluation_is_deterministic_and_bounded(self):
        step = self._step(16)
        first = evaluate_decision(self.log, step, samples=12, rollouts=1, seed=5)
        second = evaluate_decision(self.log, step, samples=12, rollouts=1, seed=5)
        self.assertEqual(first, second)
        self.assertIn(first["verdict"], ("best", "neutral", "worse"))
        self.assertLessEqual(first["best_win_probability"], 1.0)
        self.assertGreaterEqual(first["best_win_probability"],
                                first["actual_win_probability"])
        self.assertTrue(1 <= len(first["top"]) <= 5)
        self.assertEqual(first["actual_move"]["action"], step["action"])

    def test_evaluate_log_covers_only_hero_decisions(self):
        result = evaluate_log(self.log, STASZEK, samples=2, rollouts=1, seed=1)
        self.assertEqual(result["player"], STASZEK)
        self.assertEqual(len(result["decisions"]), 18)
        self.assertTrue(all(d["actor"] == STASZEK for d in result["decisions"]))
        self.assertTrue(all(d["kind"] in ("action", "response")
                            for d in result["decisions"]))

    def test_payload_carries_optional_evaluation(self):
        evaluation = {"decisions": [{"step_index": 5}]}
        payload = payload_for(self.log, STASZEK, evaluation)
        self.assertEqual(payload["evaluation"], evaluation)
        self.assertIsNone(payload_for(self.log, STASZEK)["evaluation"])


if __name__ == "__main__":
    unittest.main()
