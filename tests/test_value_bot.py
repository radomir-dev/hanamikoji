import random
import unittest

import numpy as np

from bots import greedy_bot, value_bot
from bots.value_features import FEATURE_DIM, encode
from bots.value_model import predict
from hanamikoji.moves import legal_choices
from hanamikoji.rules import Game
from hanamikoji.sampling import sample_game


def _offer(game: Game) -> dict:
    pending = game.pending
    if pending["kind"] == "gift":
        return {"kind": "gift", "cards": list(pending["cards"])}
    return {
        "kind": "competition",
        "groups": [list(pending["groups"][0]), list(pending["groups"][1])],
    }


class ValueBotTest(unittest.TestCase):
    def test_sampled_world_matches_visible_state(self):
        rng = random.Random(3)
        for seed in range(4):
            game = Game(seed)
            while game.winner is None:
                kind, seat = game.waiting
                view = game.view(seat)
                offer = _offer(game) if kind == "choice" else None
                sampled = sample_game(view, offer, rng)
                self.assertEqual(sampled.view(seat), view)
                if kind == "action":
                    game.apply_action(seat, greedy_bot.on_action(view))
                else:
                    game.apply_choice(seat, rng.choice(legal_choices(game, seat)))

    def test_features_and_weights(self):
        weights = value_bot.default_weights()
        game = Game(11)
        vector = encode(game.view(0))
        self.assertEqual(vector.shape, (FEATURE_DIM,))
        self.assertTrue(np.isfinite(vector).all())
        probability = predict(weights, vector[None, :])[0]
        self.assertGreaterEqual(probability, 0.0)
        self.assertLessEqual(probability, 1.0)

    def test_bot_moves_are_legal(self):
        weights = value_bot.default_weights()
        for seed in range(3):
            game = Game(50 + seed)
            rng = random.Random(seed)
            bot = seed % 2
            while game.winner is None:
                kind, seat = game.waiting
                view = game.view(seat)
                if seat == bot and kind == "action":
                    action = value_bot.choose_action(view, weights, budget=0.02, rng=rng)
                    game.apply_action(seat, action)
                elif seat == bot:
                    choice = value_bot.choose_offer(view, _offer(game), weights, budget=0.02, rng=rng)
                    game.apply_choice(seat, choice)
                elif kind == "action":
                    game.apply_action(seat, greedy_bot.on_action(view))
                else:
                    game.apply_choice(seat, greedy_bot.on_offer(view, _offer(game)))


if __name__ == "__main__":
    unittest.main()
