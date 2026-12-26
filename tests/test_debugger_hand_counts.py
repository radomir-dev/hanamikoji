import unittest

from debugger.hidden import hidden_stats
from debugger.snapshot import _hand_counts
from hanamikoji.debug_game import BOT, HUMAN, DebugGame

BOT_HAND = [0, 0, 1, 1, 2, 2]


def phase_of(game):
    if game.winner is not None:
        return "game_over"
    kind, seat = game.waiting
    if kind == "setup":
        return "setup"
    if kind == "reveal":
        return "reveal_secret"
    if kind == "draw":
        return "bot_draw"
    if kind == "choice":
        return "human_choice" if seat == HUMAN else "bot_choice"
    return "human_action" if seat == HUMAN else "bot_action"


class HandCountsTest(unittest.TestCase):
    def setUp(self):
        self.game = DebugGame(first_player=HUMAN)
        self.game.setup_round(BOT_HAND)

    def counts(self):
        phase = phase_of(self.game)
        counts = _hand_counts(self.game, phase)
        stats = hidden_stats(self.game, phase)
        if stats is not None:
            hand = next(group["capacity"] for group in stats["groups"] if group["key"] == "hand")
            self.assertEqual(hand, counts["human"])
        return counts

    def test_setup_starts_at_six(self):
        self.assertEqual(_hand_counts(DebugGame(), "setup"), {"human": 6, "bot": 6})

    def test_first_player_hand_walks_through_draw_and_action(self):
        self.assertEqual(self.counts(), {"human": 7, "bot": 6})
        self.game.apply_hidden_action(HUMAN, "secret")
        self.assertEqual(self.counts(), {"human": 6, "bot": 6})
        self.game.supply_bot_draw(5)
        self.assertEqual(self.counts(), {"human": 6, "bot": 7})
        self.game.apply_action(BOT, {"action": "gift", "cards": [0, 1, 2]})
        self.assertEqual(self.counts(), {"human": 6, "bot": 4})
        self.game.apply_choice(HUMAN, 0)
        self.assertEqual(self.counts(), {"human": 7, "bot": 4})
        self.game.apply_hidden_action(HUMAN, "trade_off")
        self.assertEqual(self.counts(), {"human": 5, "bot": 4})

    def test_first_player_bot_does_not_draw_before_bot_draw(self):
        self.game = DebugGame(first_player=BOT)
        self.game.setup_round(BOT_HAND)
        self.assertEqual(self.counts(), {"human": 6, "bot": 6})
        self.game.supply_bot_draw(5)
        self.assertEqual(self.counts(), {"human": 6, "bot": 7})
        self.game.apply_action(BOT, {"action": "gift", "cards": [0, 1, 2]})
        self.assertEqual(self.counts(), {"human": 6, "bot": 4})
        self.game.apply_choice(HUMAN, 0)
        self.assertEqual(self.counts(), {"human": 7, "bot": 4})

    def test_each_action_subtracts_its_cost(self):
        expected = {"secret": 6, "trade_off": 5, "gift": 4, "competition": 3}
        for action, after in expected.items():
            game = DebugGame(first_player=HUMAN)
            game.setup_round(BOT_HAND)
            pool = game.hands[HUMAN]
            if action == "secret":
                game.apply_action(HUMAN, {"action": "secret", "card": pool[0]})
            elif action == "trade_off":
                game.apply_action(HUMAN, {"action": "trade_off", "cards": pool[:2]})
            elif action == "gift":
                game.apply_action(HUMAN, {"action": "gift", "cards": pool[:3]})
            else:
                game.apply_action(HUMAN, {"action": "competition", "groups": [pool[:2], pool[2:4]]})
            counts = _hand_counts(game, phase_of(game))
            self.assertEqual(counts["human"], after, action)
            self.assertEqual(counts["bot"], 6, action)


if __name__ == "__main__":
    unittest.main()
