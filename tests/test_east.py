import unittest
from pathlib import Path

from bots.east_bot import (
    BUILD,
    action_command,
    offer_command,
    parse_action_reply,
    parse_choice_reply,
    state_context,
)
from hanamikoji.match import play_match
from hanamikoji.tournament import load_registry

ROOT = Path(__file__).resolve().parent.parent


def _state():
    return {
        "player": 1,
        "hand": [0, 2, 6],
        "public": [
            [1, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 1, 0],
        ],
        "actions_used": [["secret"], ["gift"]],
        "geisha_owner": [0, 1, -1, 1, -1, 0, -1],
        "secret": 3,
        "discards": [2, 4],
    }


class EastFormatTest(unittest.TestCase):
    def test_state_context(self):
        context = state_context(_state())
        self.assertEqual(
            context,
            [
                "0,2,6",
                "0,0,0,0,0,1,0",
                "1,0,0,0,0,0,0",
                "0010",
                "1000",
                "psfsfpf",
                "3",
                "2,4",
            ],
        )
        self.assertEqual(action_command(_state()), "A " + " ".join(context))

    def test_offer_commands(self):
        gift = offer_command(_state(), {"kind": "gift", "cards": [0, 1, 6]})
        self.assertTrue(gift.startswith("G "))
        self.assertTrue(gift.endswith(" 0,1,6"))
        competition = offer_command(
            _state(), {"kind": "competition", "groups": [[0, 1], [2, 6]]}
        )
        self.assertTrue(competition.startswith("C "))
        self.assertTrue(competition.endswith(" 0,1,2,6"))

    def test_parse_replies(self):
        self.assertEqual(parse_action_reply("OK 4"), {"action": "secret", "card": 4})
        self.assertEqual(parse_action_reply("OK 0 6"), {"action": "trade_off", "cards": [0, 6]})
        self.assertEqual(parse_action_reply("OK 1 2 4"), {"action": "gift", "cards": [1, 2, 4]})
        self.assertEqual(
            parse_action_reply("OK 1 5 6 6"),
            {"action": "competition", "groups": [[1, 5], [6, 6]]},
        )
        self.assertEqual(parse_choice_reply("CHOICE 2"), 2)
        for bad in ("ERROR x", "OK", "OK 1 2 3 4 5", ""):
            with self.assertRaises(ValueError):
                parse_action_reply(bad)
        for bad in ("CHOICE", "CHOICE x", "OK 1"):
            with self.assertRaises(ValueError):
                parse_choice_reply(bad)


@unittest.skipUnless((BUILD / "EastWorker.class").exists(), "run bots/setup_east.sh first")
class EastIntegrationTest(unittest.TestCase):
    def test_east_vs_random(self):
        registry = {entry["name"]: entry for entry in load_registry(ROOT / "bots.json")}
        result = play_match(
            [registry["random"], registry["east_fuzzy"]],
            70,
            5.0,
            str(ROOT),
            max_rounds=30,
        )
        self.assertEqual(result["reason"], "normal", result["detail"])


if __name__ == "__main__":
    unittest.main()
