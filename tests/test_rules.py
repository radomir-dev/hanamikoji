import unittest
from collections import Counter

from hanamikoji import rules
from hanamikoji.replay import replay_moves


def _total_cards(game: rules.Game) -> Counter:
    counts = Counter(game.hands[0]) + Counter(game.hands[1])
    counts[game.removed] += 1
    counts.update(game.draw_pile)
    return counts


class RulesTest(unittest.TestCase):
    def test_deck_composition_and_determinism(self):
        game = rules.Game(42)
        self.assertEqual(_total_cards(game), Counter(rules.FULL_DECK))
        self.assertEqual(len(game.hands[0]), 7)
        self.assertEqual(len(game.hands[1]), 6)
        self.assertEqual(len(game.draw_pile), 7)
        other = rules.Game(42)
        self.assertEqual(game.view(0), other.view(0))
        self.assertEqual(game.hands, other.hands)
        self.assertEqual(game.draw_pile, other.draw_pile)

    def test_view_hides_opponent_hidden_information(self):
        game = rules.Game(7)
        game.hands[0] = [5, 1, 2, 3, 4, 6, 6]
        game.hands[1] = [0, 0, 1, 1, 2, 2]
        game.draw_pile = [0]
        game.apply_action(0, {"action": "secret", "card": 5})
        mine = game.view(0)
        theirs = game.view(1)
        self.assertEqual(mine["secret"], 5)
        self.assertIsNone(theirs["secret"])
        self.assertEqual(theirs["unseen_counts"][5], mine["unseen_counts"][5] + 1)
        self.assertNotIn("opponent_hand", theirs)
        self.assertEqual(len(mine["hand"]), 6)

    def test_gift_requires_opponent_choice_and_places_cards(self):
        game = rules.Game(3)
        game.hands[0] = [0, 0, 1, 2, 3, 4]
        game.used[0] = set()
        offer = [1, 2, 3]
        game.apply_action(0, {"action": "gift", "cards": offer})
        self.assertEqual(game.waiting, ("choice", 1))
        self.assertEqual(game.pending["kind"], "gift")
        with self.assertRaises(rules.IllegalMove):
            game.apply_choice(0, 2)
        with self.assertRaises(rules.IllegalMove):
            game.apply_choice(1, 3)
        game.apply_choice(1, 0)
        self.assertEqual(game.public[1][offer[0]], 1)
        self.assertEqual(game.public[0][offer[1]], 1)
        self.assertEqual(game.public[0][offer[2]], 1)
        self.assertEqual(game.waiting, ("action", 1))
        self.assertEqual(len(game.hands[0]), 3)

    def test_competition_choice_places_groups(self):
        game = rules.Game(4)
        game.hands[0] = [1, 1, 2, 2, 5, 6]
        groups = [[1, 1], [2, 2]]
        game.apply_action(0, {"action": "competition", "groups": groups})
        self.assertEqual(game.waiting, ("choice", 1))
        game.apply_choice(1, 1)
        self.assertEqual(game.public[1][2], 2)
        self.assertEqual(game.public[0][1], 2)
        self.assertEqual(game.public[1][1], 0)
        self.assertEqual(game.public[0][2], 0)

    def test_illegal_actions(self):
        game = rules.Game(5)
        card = game.hands[0][0]
        with self.assertRaises(rules.IllegalMove):
            game.apply_action(1, {"action": "secret", "card": card})
        with self.assertRaises(rules.IllegalMove):
            game.apply_action(0, {"action": "secret", "card": 9})
        with self.assertRaises(rules.IllegalMove):
            game.apply_action(0, {"action": "gift", "cards": [0, 1]})
        missing = [c for c in range(7) if c not in game.hands[0]]
        if missing:
            with self.assertRaises(rules.IllegalMove):
                game.apply_action(0, {"action": "secret", "card": missing[0]})
        game.apply_action(0, {"action": "secret", "card": card})
        with self.assertRaises(rules.IllegalMove):
            game.apply_action(0, {"action": "secret", "card": card})

    def test_round_history_masks_hidden_cards_and_resolves_choices(self):
        game = rules.Game(12)
        game.hands[0] = [5, 1, 2, 3, 4, 6, 6]
        game.hands[1] = [0, 0, 1, 1, 2, 2]
        game.draw_pile = [0, 1]
        game.apply_action(0, {"action": "secret", "card": 5})
        self.assertEqual(game.view(0)["round_history"][0]["cards"], [5])
        self.assertEqual(game.view(1)["round_history"][0]["cards"], [None])
        offer = game.hands[1][:3]
        game.apply_action(1, {"action": "gift", "cards": offer})
        self.assertIsNone(game.view(0)["round_history"][-1]["choice"])
        game.apply_choice(0, 1)
        for player in (0, 1):
            entry = game.view(player)["round_history"][-1]
            self.assertEqual(entry["action"], "gift")
            self.assertEqual(entry["choice"], 1)
            self.assertEqual(entry["cards"], offer)

    def test_scoring_flips_marks_and_keeps_ties(self):
        game = rules.Game(6)
        game.marks = [0, 1, -1, -1, -1, -1, -1]
        game.public = [[1, 1, 1, 0, 0, 0, 0], [0, 1, 0, 1, 0, 0, 0]]
        game.secrets = [None, None]
        game._score_round()
        self.assertEqual(game.marks[:4], [0, 1, 0, 1])
        self.assertEqual(game.round, 1)
        self.assertEqual(game.first_player, 1)
        self.assertIsNone(game.winner)

    def test_win_conditions_and_tiebreak(self):
        game = rules.Game(7)
        game.marks = [0, 0, 0, 0, 1, 1, -1]
        game.public = [[0] * 7, [0] * 7]
        game.secrets = [None, None]
        game._score_round()
        self.assertEqual(game.winner, 0)

        game = rules.Game(8)
        game.marks = [0, 0, 0, 1, 1, 1, -1]
        game.public = [[0, 0, 0, 0, 0, 0, 2], [0, 0, 0, 0, 0, 0, 0]]
        game.secrets = [None, None]
        game._score_round()
        self.assertEqual([game.score(0), game.score(1)], [11, 10])
        self.assertEqual(game.winner, 0)

        game = rules.Game(9)
        game.marks = [0, 0, 0, 0, 1, 1, 1]
        game.public = [[0] * 7, [0] * 7]
        game.secrets = [None, None]
        self.assertEqual([game.score(0), game.score(1)], [9, 12])
        game._score_round()
        self.assertEqual(game.winner, 1)

    def test_max_rounds_tiebreak(self):
        game = rules.Game(10, max_rounds=1)
        game.marks = [0, 1, -1, -1, -1, -1, -1]
        game.public = [[0] * 7, [0] * 7]
        game.secrets = [None, None]
        game._score_round()
        self.assertEqual(game.winner, -1)
        game = rules.Game(11, max_rounds=1)
        game.marks = [0, -1, -1, -1, -1, -1, -1]
        game.public = [[0] * 7, [0] * 7]
        game.secrets = [None, None]
        game._score_round()
        self.assertEqual(game.winner, 0)

    def test_full_game_and_replay(self):
        for seed in range(20):
            game = rules.Game(seed, max_rounds=30)
            moves = []
            rng = __import__("random").Random(seed)
            while game.winner is None:
                kind, seat = game.waiting
                if kind == "action":
                    available = sorted(set(rules.ACTIONS) - game.used[seat])
                    action = rng.choice(available)
                    hand = game.hands[seat]
                    if action == "secret":
                        payload = {"action": "secret", "card": rng.choice(hand)}
                    elif action == "trade_off":
                        payload = {"action": "trade_off", "cards": rng.sample(hand, 2)}
                    elif action == "gift":
                        payload = {"action": "gift", "cards": rng.sample(hand, 3)}
                    else:
                        cards = rng.sample(hand, 4)
                        payload = {"action": "competition", "groups": [cards[:2], cards[2:]]}
                    moves.append({"seat": seat, "action": payload})
                    game.apply_action(seat, payload)
                else:
                    count = len(game.pending["cards"]) if game.pending["kind"] == "gift" else 2
                    choice = rng.randrange(count)
                    moves.append({"seat": seat, "choice": choice})
                    game.apply_choice(seat, choice)
            replayed = replay_moves(seed, moves, max_rounds=30)
            self.assertEqual(replayed.winner, game.winner)
            self.assertEqual(replayed.marks, game.marks)
            self.assertEqual([replayed.score(0), replayed.score(1)], [game.score(0), game.score(1)])
            self.assertEqual(replayed.round, game.round)


if __name__ == "__main__":
    unittest.main()
