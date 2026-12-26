import unittest
from collections import Counter

from hanamikoji import rules
from hanamikoji.cards import FULL_DECK
from hanamikoji.debug_game import BOT, HUMAN, DebugGame
from hanamikoji.validation import IllegalMove

BOT_HAND = [0, 0, 1, 1, 2, 2]


class DebugGameSetupTest(unittest.TestCase):
    def test_setup_puts_remaining_cards_in_human_pool(self):
        game = DebugGame(first_player=HUMAN)
        game.setup_round(BOT_HAND)
        self.assertEqual(game.hands[BOT], BOT_HAND)
        self.assertEqual(len(game.hands[HUMAN]), 15)
        self.assertEqual(Counter(game.hands[HUMAN] + game.hands[BOT]), Counter(FULL_DECK))
        self.assertEqual(game.waiting, ("action", HUMAN))

    def test_invalid_bot_hands_are_rejected(self):
        game = DebugGame()
        for hand in ([0, 1, 2], [0, 0, 0, 1, 1, 2], [0, 0, 1, 1, 2, 9], ["0", 0, 1, 1, 2, 2]):
            with self.assertRaises(IllegalMove):
                game.setup_round(hand)
        self.assertEqual(game.waiting, ("setup", HUMAN))

    def test_bot_draw_comes_from_pool_and_view_stays_standard(self):
        game = DebugGame(first_player=BOT)
        game.setup_round(BOT_HAND)
        self.assertEqual(game.waiting, ("draw", BOT))
        with self.assertRaises(IllegalMove):
            game.supply_bot_draw(0)
        game.supply_bot_draw(6)
        self.assertEqual(game.hands[BOT], BOT_HAND + [6])
        self.assertEqual(game.hands[HUMAN].count(6), 4)
        view = game.view(BOT)
        self.assertEqual(view["drawn_card"], 6)
        self.assertEqual(view["draw_pile_remaining"], 7)
        self.assertEqual(set(view), set(rules.Game(1).view(0)))
        with self.assertRaises(IllegalMove):
            game.supply_bot_draw(6)

    def test_human_can_play_cards_from_anywhere_in_the_pool(self):
        game = DebugGame(first_player=HUMAN)
        game.setup_round(BOT_HAND)
        game.apply_action(HUMAN, {"action": "secret", "card": 6})
        view = game.view(BOT)
        self.assertIsNone(view["secret"])
        self.assertEqual(view["round_history"][0]["cards"], [None])
        self.assertEqual(view["unseen_counts"][6], 5)
        self.assertNotIn("human_hand", view)
        self.assertEqual(game.waiting, ("draw", BOT))


class DebugGameRoundTest(unittest.TestCase):
    def setUp(self):
        self.game = DebugGame(first_player=HUMAN)
        self.game.setup_round(BOT_HAND)

    def _bot(self, draw, action):
        self.game.supply_bot_draw(draw)
        self.game.apply_action(BOT, action)

    def test_full_round_with_all_actions_and_offers(self):
        game = self.game
        game.apply_action(HUMAN, {"action": "secret", "card": 3})
        self._bot(5, {"action": "gift", "cards": [0, 1, 2]})
        game.apply_choice(HUMAN, 0)
        game.apply_action(HUMAN, {"action": "trade_off", "cards": [3, 4]})
        self._bot(5, {"action": "competition", "groups": [[0, 1], [2, 5]]})
        game.apply_choice(HUMAN, 1)
        game.apply_action(HUMAN, {"action": "gift", "cards": [6, 6, 5]})
        game.apply_choice(BOT, 2)
        self._bot(6, {"action": "secret", "card": 5})
        game.apply_action(HUMAN, {"action": "competition", "groups": [[3, 4], [4, 5]]})
        game.apply_choice(BOT, 0)
        self._bot(6, {"action": "trade_off", "cards": [6, 6]})
        self.assertEqual(game.round, 1)
        self.assertEqual(game.first_player, BOT)
        self.assertEqual(game.waiting, ("setup", HUMAN))
        self.assertEqual(game.removed, 6)
        self.assertEqual(game.marks, [-1, 1, -1, -1, -1, -1, 0])
        self.assertEqual([game.score(0), game.score(1)], [5, 2])
        self.assertEqual(game.secrets, [None, None])


if __name__ == "__main__":
    unittest.main()
