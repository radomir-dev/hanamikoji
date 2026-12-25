import random
import unittest
from pathlib import Path

from bots.will_dqn_format import (
    INT_DICT,
    action_payload,
    candidate_actions,
    feature_vector,
    opponent_hand_size,
)
from hanamikoji import rules
from hanamikoji.match import play_match
from hanamikoji.tournament import load_registry

ROOT = Path(__file__).resolve().parent.parent
DQN_PYTHON = ROOT / "bots/vendor/dqn-venv/bin/python"
DQN_MODEL = ROOT / "bots/vendor/will/Models/DQN_Model_baseline.pth"


class WillDqnFormatTest(unittest.TestCase):
    def test_features_and_candidates_on_random_games(self):
        rng = random.Random(0)
        for seed in range(5):
            game = rules.Game(seed, max_rounds=10)
            while game.winner is None:
                kind, seat = game.waiting
                view = game.view(seat)
                self.assertEqual(opponent_hand_size(view), len(game.hands[1 - seat]))
                vector = feature_vector(view)
                self.assertEqual(len(vector), 40)
                if kind == "action":
                    candidates = candidate_actions(view)
                    self.assertTrue(candidates)
                    for action, action_id in candidates:
                        self.assertEqual(tuple(INT_DICT[action_id]), tuple(action))
                        payload = action_payload(view, action)
                        self.assertIn(payload["action"], rules.ACTIONS)
                        self.assertIsInstance(payload, dict)
                    chosen = rng.choice(candidates)[0]
                    game.apply_action(seat, action_payload(view, chosen))
                else:
                    game.apply_choice(seat, rng.randrange(len(game.pending["cards"])
                                                          if game.pending["kind"] == "gift" else 2))

    def test_feature_vector_layout(self):
        state = {
            "player": 1,
            "hand": [0, 2, 6],
            "actions_used": [["secret", "gift"], ["secret"]],
            "secret": 3,
            "discards": [],
            "public": [[1, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 1, 0]],
            "geisha_owner": [0, 1, -1, 1, 0, -1, 0],
            "draw_pile_remaining": 5,
            "round_history": [],
        }
        vector = feature_vector(state)
        self.assertEqual(len(vector), 40)
        self.assertEqual(vector[0:7], [0, 2, 6, 0, 0, 0, 0])
        self.assertEqual(vector[7:11], [2, 3, 4, 0])
        self.assertEqual(vector[11:14], [3, -1, -1])
        self.assertEqual(vector[14:21], [0, 0, 0, 0, 0, 1, 0])
        self.assertEqual(vector[21:28], [1, 0, 0, 0, 0, 0, 0])
        self.assertEqual(vector[28:35], [-1, 1, 0, 1, -1, 0, -1])
        self.assertEqual(vector[35:39], [2, 4, 0, 0])
        self.assertEqual(vector[39], opponent_hand_size(state))


@unittest.skipUnless(DQN_PYTHON.exists() and DQN_MODEL.exists(), "run bots/setup_will.sh first")
class WillDqnIntegrationTest(unittest.TestCase):
    def test_baseline_checkpoint_vs_random(self):
        registry = {entry["name"]: entry for entry in load_registry(ROOT / "bots.json")}
        result = play_match(
            [registry["random"], registry["will_dqn_baseline"]],
            60,
            5.0,
            str(ROOT),
            max_rounds=30,
        )
        self.assertEqual(result["reason"], "normal", result["detail"])


if __name__ == "__main__":
    unittest.main()
