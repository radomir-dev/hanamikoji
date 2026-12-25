import unittest

from bots import will_agents


def _state(hand, action=None):
    return {"hand": hand, "actions_available": [action] if action else []}


class WillAgentsTest(unittest.TestCase):
    def test_max_agent_selection(self):
        action, _ = will_agents.make_handlers("max")
        hand = [0, 1, 2, 3, 4, 5, 6]
        self.assertEqual(action(_state(hand, "secret")), {"action": "secret", "card": 6})
        self.assertEqual(
            action(_state(hand, "trade_off")), {"action": "trade_off", "cards": [5, 6]}
        )
        self.assertEqual(
            action(_state(hand, "gift")), {"action": "gift", "cards": [4, 5, 6]}
        )
        self.assertEqual(
            action(_state(hand, "competition")),
            {"action": "competition", "groups": [[3, 4], [5, 6]]},
        )

    def test_min_agent_selection(self):
        action, _ = will_agents.make_handlers("min")
        hand = [0, 1, 2, 3, 4, 5, 6]
        self.assertEqual(action(_state(hand, "secret")), {"action": "secret", "card": 0})
        self.assertEqual(
            action(_state(hand, "trade_off")), {"action": "trade_off", "cards": [0, 1]}
        )
        self.assertEqual(
            action(_state(hand, "gift")), {"action": "gift", "cards": [0, 1, 2]}
        )
        self.assertEqual(
            action(_state(hand, "competition")),
            {"action": "competition", "groups": [[0, 1], [2, 3]]},
        )

    def test_responses(self):
        _, max_offer = will_agents.make_handlers("max")
        _, min_offer = will_agents.make_handlers("min")
        _, random_offer = will_agents.make_handlers("random")
        gift = {"kind": "gift", "cards": [1, 5, 3]}
        self.assertEqual(max_offer({}, gift), 1)
        self.assertEqual(min_offer({}, gift), 2)
        self.assertIn(random_offer({}, gift), (0, 1, 2))
        self.assertEqual(min_offer({}, {"kind": "gift", "cards": [0, 0, 0]}), 2)
        competition = {"kind": "competition", "groups": [[0, 1], [2, 3]]}
        self.assertEqual(max_offer({}, competition), 1)
        self.assertEqual(min_offer({}, competition), 0)
        self.assertIn(random_offer({}, competition), (0, 1))
        tied = {"kind": "competition", "groups": [[1, 2], [0, 3]]}
        self.assertEqual(max_offer({}, tied), 1)
        self.assertEqual(min_offer({}, tied), 1)

    def test_clever_agent_returns_legal_action(self):
        action, _ = will_agents.make_handlers("clever")
        will_agents.RNG.seed(7)
        state = {
            "hand": [0, 0, 2, 4, 5, 6],
            "actions_available": ["secret", "trade_off", "gift", "competition"],
        }
        result = action(state)
        self.assertIn(result["action"], ("secret", "trade_off", "gift", "competition"))


if __name__ == "__main__":
    unittest.main()
