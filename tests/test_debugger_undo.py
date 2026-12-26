import json
import sys
import tempfile
import unittest
from pathlib import Path

from debugger.session import CommandError, DebugSession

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


class DebugUndoTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.script = Path(self.temp.name) / "scripted_bot.py"
        self.script.write_text(SCRIPTED_BOT, encoding="utf-8")

    def _session(self):
        spec = {
            "name": "scripted",
            "command": [sys.executable, "-u", str(self.script),
                        json.dumps([{"action": "gift", "cards": [0, 1, 2]}]), json.dumps([0])],
        }
        return DebugSession(spec, str(ROOT), BOT_HAND, 0)

    def test_undo_replays_prefix_and_steps_back_to_start(self):
        bot = self._session()
        bot.submit_action({"action": "secret"})
        bot.choose_draw(5)
        self.assertEqual(bot.snapshot()["phase"], "bot_action")
        bot.calculate_bot_action()
        bot.confirm_bot_decision()
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "human_choice")
        self.assertEqual(len(snap["log"]), 1)
        self.assertTrue(snap["can_undo"])
        bot = bot.undo()
        self.assertEqual(bot.snapshot()["phase"], "bot_decision")
        bot = bot.undo()
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "bot_action")
        self.assertEqual(snap["log"], [])
        self.assertEqual(snap["history"][0]["cards"], [None])
        self.assertIsNone(snap["notice"])
        self.assertTrue(snap["can_undo"])
        self.assertEqual(snap["hands"]["human"].count(5), 3)
        self.assertIn(5, snap["hands"]["bot"])
        bot = bot.undo()
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "bot_draw")
        self.assertEqual(snap["hands"]["human"].count(5), 4)
        bot.choose_draw(4)
        bot.calculate_bot_action()
        bot.confirm_bot_decision()
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "human_choice")
        self.assertIn(4, snap["hands"]["bot"])
        self.assertIsNone(snap["notice"])
        bot = bot.undo()
        bot = bot.undo()
        bot = bot.undo()
        bot = bot.undo()
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "human_action")
        self.assertEqual(snap["history"], [])
        self.assertEqual(snap["log"], [])
        self.assertFalse(snap["can_undo"])
        with self.assertRaises(CommandError):
            bot.undo()
        bot.close()


if __name__ == "__main__":
    unittest.main()
