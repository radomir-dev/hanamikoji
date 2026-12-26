import math
import unittest

from hanamikoji.debug_game import BOT, HUMAN, DebugGame, trivial_offer_choice
from debugger.hidden import hidden_stats

BOT_HAND = [0, 0, 1, 1, 2, 2]


class TrivialOfferTest(unittest.TestCase):
    def test_identical_gift_and_competition_groups_are_trivial(self):
        self.assertEqual(trivial_offer_choice({"kind": "gift", "cards": [6, 6, 6]}), 0)
        self.assertIsNone(trivial_offer_choice({"kind": "gift", "cards": [5, 6, 6]}))
        self.assertEqual(
            trivial_offer_choice({"kind": "competition", "groups": [[1, 3], [3, 1]]}), 0,
        )
        self.assertIsNone(
            trivial_offer_choice({"kind": "competition", "groups": [[1, 3], [0, 3]]}),
        )
        self.assertIsNone(trivial_offer_choice(None))


class HiddenStatsTest(unittest.TestCase):
    def setUp(self):
        self.game = DebugGame(first_player=HUMAN)
        self.game.setup_round(BOT_HAND)

    def _groups(self, phase):
        stats = hidden_stats(self.game, phase)
        self.assertIsNotNone(stats)
        groups = {group["key"]: group for group in stats["groups"]}
        self.assertEqual(sum(group["capacity"] for group in groups.values()), stats["total"])
        for group in groups.values():
            self.assertAlmostEqual(sum(group["expected"]), group["capacity"], places=2)
            self.assertTrue(all(0.0 <= prob <= 1.0 for prob in group["probabilities"]))
        return stats, groups

    def test_initial_groups_match_unseen_counts(self):
        stats, groups = self._groups("human_action")
        self.assertEqual(stats["total"], 15)
        self.assertEqual(groups["hand"]["capacity"], 7)
        self.assertEqual(groups["secret"]["capacity"], 0)
        self.assertEqual(groups["discards"]["capacity"], 0)
        self.assertEqual(groups["box"]["capacity"], 1)
        self.assertEqual(groups["deck"]["capacity"], 7)
        self.assertAlmostEqual(groups["box"]["probabilities"][6], 5 / 15, places=4)
        self.assertAlmostEqual(groups["hand"]["expected"][6], 7 * 5 / 15, places=3)
        probability = 1 - math.comb(10, 7) / math.comb(15, 7)
        self.assertAlmostEqual(groups["hand"]["probabilities"][6], probability, places=4)

    def test_hidden_actions_change_group_capacities(self):
        self.game.apply_hidden_action(HUMAN, "secret")
        stats, groups = self._groups("bot_draw")
        self.assertEqual(groups["hand"]["capacity"], 6)
        self.assertEqual(groups["secret"]["capacity"], 1)
        self.game.supply_bot_draw(5)
        stats, groups = self._groups("bot_action")
        self.assertEqual(stats["total"], 14)
        self.assertEqual(groups["deck"]["capacity"], 6)
        self.game.apply_action(BOT, {"action": "gift", "cards": [0, 1, 2]})
        self.game.apply_choice(HUMAN, 0)
        self.game.apply_hidden_action(HUMAN, "trade_off")
        stats, groups = self._groups("bot_draw")
        self.assertEqual(groups["discards"]["capacity"], 2)
        self.assertEqual(groups["secret"]["capacity"], 1)
        self.assertEqual(groups["hand"]["capacity"], 5)

    def test_explicit_actions_are_still_hidden_from_bot(self):
        self.game.apply_action(HUMAN, {"action": "secret", "card": 6})
        stats, groups = self._groups("bot_draw")
        self.assertEqual(stats["total"], 15)
        self.assertEqual(groups["secret"]["capacity"], 1)
        self.assertEqual(groups["hand"]["capacity"], 6)
        self.game.supply_bot_draw(5)
        self.game.apply_action(BOT, {"action": "gift", "cards": [0, 1, 2]})
        self.game.apply_choice(HUMAN, 0)
        self.game.apply_action(HUMAN, {"action": "trade_off", "cards": [3, 4]})
        stats, groups = self._groups("bot_draw")
        self.assertEqual(groups["discards"]["capacity"], 2)

    def test_hidden_stats_absent_before_round_setup(self):
        game = DebugGame()
        self.assertIsNone(hidden_stats(game, "setup"))


if __name__ == "__main__":
    unittest.main()
