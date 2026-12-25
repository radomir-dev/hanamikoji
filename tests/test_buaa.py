import time
import unittest
from pathlib import Path

from bots.buaa_bot import BRIDGE
from bots.t3_format import parse_reply, view_to_input
from hanamikoji.match import play_match
from hanamikoji.tournament import load_registry

ROOT = Path(__file__).resolve().parent.parent


class BuaaConversionTest(unittest.TestCase):
    def test_view_to_input_tokens_and_masking(self):
        state = {
            "player": 1,
            "hand": [0, 1, 6],
            "geisha_owner": [0, -1, 1, 1, -1, 0, -1],
            "round_history": [
                {"seat": 0, "action": "secret", "cards": [None]},
                {"seat": 1, "action": "trade_off", "cards": [1, 2]},
                {"seat": 0, "action": "gift", "cards": [0, 1, 2], "choice": 1},
                {"seat": 1, "action": "competition", "groups": [[0, 1], [2, 6]], "choice": 0},
            ],
        }
        history, cards, board = view_to_input(state)
        self.assertEqual(history, "1X 2BC 3ABC-B 4ABCG-AB")
        self.assertEqual(cards, "ABG")
        self.assertEqual(board, [-1, 0, 1, 1, 0, -1, 0])

    def test_view_to_input_pending_offer(self):
        state = {
            "player": 0,
            "hand": [3, 4],
            "geisha_owner": [-1] * 7,
            "round_history": [
                {"seat": 1, "action": "gift", "cards": [2, 5, 6], "choice": None},
            ],
        }
        history, cards, board = view_to_input(state)
        self.assertEqual(history, "3CFG")
        self.assertEqual(cards, "DE")
        self.assertEqual(board, [0] * 7)

    def test_parse_action_reply(self):
        self.assertEqual(parse_reply("1E", None), {"action": "secret", "card": 4})
        self.assertEqual(parse_reply("2BC", None), {"action": "trade_off", "cards": [1, 2]})
        self.assertEqual(parse_reply("3ACD", None), {"action": "gift", "cards": [0, 2, 3]})
        self.assertEqual(
            parse_reply("4ABDG", None),
            {"action": "competition", "groups": [[0, 1], [3, 6]]},
        )
        for bad in ("-C", "5ABC", "1", "1H", "2A", "3AB", "4ABC", ""):
            with self.assertRaises(ValueError):
                parse_reply(bad, None)

    def test_parse_offer_reply(self):
        gift = {"kind": "gift", "cards": [2, 2, 6]}
        self.assertEqual(parse_reply("-C", gift), 0)
        self.assertEqual(parse_reply("-G", gift), 2)
        competition = {"kind": "competition", "groups": [[0, 1], [2, 6]]}
        self.assertEqual(parse_reply("-AB", competition), 0)
        self.assertEqual(parse_reply("-CG", competition), 1)
        for bad in ("AB", "-A", "-AC", "-AA"):
            with self.assertRaises(ValueError):
                parse_reply(bad, competition)


@unittest.skipUnless(BRIDGE.exists(), "run bots/setup_buaa.sh first")
class BuaaIntegrationTest(unittest.TestCase):
    def test_buaa_vs_random(self):
        registry = {entry["name"]: entry for entry in load_registry(ROOT / "bots.json")}
        start = time.monotonic()
        result = play_match(
            [registry["random"], registry["buaa_montecarlo"]], 3, 10.0, str(ROOT), max_rounds=30
        )
        elapsed = time.monotonic() - start
        self.assertEqual(result["reason"], "normal", result["detail"])
        self.assertLess(elapsed, 30.0)


if __name__ == "__main__":
    unittest.main()
