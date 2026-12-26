import json
import sys
import tempfile
import unittest
from pathlib import Path

from debugger.auto import AUTO_ACTION_NOTICE
from debugger.session import DebugSession

ROOT = Path(__file__).resolve().parent.parent
BOT_HAND = [0, 0, 1, 1, 2, 2]

SCRIPTED_BOT = """
import json, sys
actions = json.loads(sys.argv[1])
choices = json.loads(sys.argv[2])
def send(message):
    print(json.dumps(message), flush=True)
json.loads(sys.stdin.readline())
send({"name": "scripted", "version": "1.0"})
for line in sys.stdin:
    msg = json.loads(line)
    kind = msg["type"]
    if kind == "game_over":
        break
    if kind == "choose_action":
        send({"type": "action", "id": msg["id"], "action": actions.pop(0)})
    elif kind == "respond_offer":
        send({"type": "choice", "id": msg["id"], "choice": choices.pop(0)})
"""


class DebugAutoTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.script = Path(self.temp.name) / "scripted_bot.py"
        self.script.write_text(SCRIPTED_BOT, encoding="utf-8")

    def session(self, actions=(), choices=(), first_player=0, hand=BOT_HAND):
        spec = {
            "name": "scripted",
            "command": [sys.executable, "-u", str(self.script),
                        json.dumps(list(actions)), json.dumps(list(choices))],
        }
        bot = DebugSession(spec, str(ROOT), hand, first_player)
        self.addCleanup(bot.close)
        return bot

    def test_trivial_human_offer_skips_bot_choice(self):
        bot = self.session(actions=[{"action": "secret", "card": 5}], choices=[])
        bot.submit_action({"action": "gift", "cards": [6, 6, 6]})
        bot.confirm_bot_decision()
        snap = bot.snapshot()
        self.assertEqual(snap["public"]["bot"][6], 1)
        self.assertEqual(snap["public"]["human"][6], 2)
        self.assertEqual(snap["phase"], "bot_draw")
        self.assertEqual(snap["log"], [])
        self.assertEqual(snap["history"][0]["cards"], [6, 6, 6])
        self.assertEqual(snap["history"][0]["choice"], 0)

    def test_trivial_bot_offer_skips_human_choice(self):
        bot = self.session(
            actions=[{"action": "competition", "groups": [[0, 1], [1, 0]]}],
            choices=[], first_player=1,
        )
        bot.choose_draw(5)
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "bot_action")
        self.assertIn(5, snap["hands"]["bot"])
        self.assertEqual(snap["log"], [])
        bot.calculate_bot_action()
        bot.confirm_bot_decision()
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "bot_decision")
        self.assertEqual(snap["bot_decision"], {"kind": "auto_offer"})
        self.assertIsNotNone(snap["pending"])
        bot.confirm_bot_decision()
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "human_action")
        self.assertIsNone(snap["pending"])
        self.assertEqual(snap["public"]["human"][0], 1)
        self.assertEqual(snap["public"]["human"][1], 1)
        self.assertEqual(snap["public"]["bot"][0], 1)
        self.assertEqual(snap["public"]["bot"][1], 1)
        self.assertEqual(len(snap["log"]), 1)

    def _hidden_only_session(self):
        actions = [
            {"action": "gift", "cards": [0, 1, 2]},
            {"action": "competition", "groups": [[0, 1], [2, 5]]},
            {"action": "secret", "card": 5},
            {"action": "trade_off", "cards": [6, 6]},
        ]
        bot = self.session(actions=actions, choices=[0, 0])
        bot.submit_action({"action": "secret"})
        bot.choose_draw(5)
        bot.calculate_bot_action()
        bot.confirm_bot_decision()
        bot.submit_choice(0)
        bot.submit_action({"action": "gift", "cards": [3, 4, 5]})
        bot.confirm_bot_decision()
        bot.choose_draw(5)
        bot.calculate_bot_action()
        bot.confirm_bot_decision()
        bot.submit_choice(1)
        bot.submit_action({"action": "competition", "groups": [[3, 4], [4, 5]]})
        bot.confirm_bot_decision()
        return bot

    def test_only_hidden_action_is_auto_played(self):
        bot = self._hidden_only_session()
        bot.choose_draw(6)
        self.assertEqual(bot.snapshot()["phase"], "bot_action")
        bot.calculate_bot_action()
        bot.confirm_bot_decision()
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "bot_draw")
        self.assertIn("trade_off", snap["used"]["human"])
        self.assertEqual(snap["unknown"]["trade_off"], 2)
        self.assertEqual(snap["history"][-1]["cards"], [None, None])
        self.assertEqual(snap["notice"], AUTO_ACTION_NOTICE)

    def test_undo_replays_prefix_without_auto_action(self):
        bot = self._hidden_only_session()
        bot.choose_draw(6)
        bot.calculate_bot_action()
        bot.confirm_bot_decision()
        self.assertEqual(bot.snapshot()["phase"], "bot_draw")
        bot = bot.undo()
        self.addCleanup(bot.close)
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "bot_decision")
        self.assertNotIn("trade_off", snap["used"]["human"])
        self.assertEqual(snap["unknown"]["trade_off"], 0)
        self.assertIsNone(snap["notice"])
        bot = bot.undo()
        self.addCleanup(bot.close)
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "bot_action")
        self.assertIn(6, snap["hands"]["bot"])
        bot = bot.undo()
        self.addCleanup(bot.close)
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "bot_draw")
        self.assertNotIn("trade_off", snap["used"]["human"])
        bot.choose_draw(6)
        bot.calculate_bot_action()
        bot.confirm_bot_decision()
        snap = bot.snapshot()
        self.assertIn("trade_off", snap["used"]["human"])
        self.assertEqual(snap["notice"], AUTO_ACTION_NOTICE)


if __name__ == "__main__":
    unittest.main()
