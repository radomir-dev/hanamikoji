import json
import sys
import tempfile
import unittest
from pathlib import Path

from debugger.session import CommandError, DebugSession
from hanamikoji.registry import load_registry, select_bots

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


class DebuggerTestCase(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.script = Path(self.temp.name) / "scripted_bot.py"
        self.script.write_text(SCRIPTED_BOT, encoding="utf-8")
    def spec(self, actions, choices):
        return {
            "name": "scripted",
            "command": [sys.executable, "-u", str(self.script), json.dumps(actions), json.dumps(choices)],
        }

    def session(self, actions=(), choices=(), first_player=0):
        bot = DebugSession(self.spec(list(actions), list(choices)), str(ROOT), BOT_HAND, first_player)
        self.addCleanup(bot.close)
        return bot


class DebugSessionTest(DebuggerTestCase):
    def test_human_offer_goes_to_bot_and_bot_offer_goes_to_human(self):
        bot = self.session(actions=[{"action": "gift", "cards": [0, 1, 2]}], choices=[0])
        self.assertEqual(bot.phase, "human_action")
        bot.submit_action({"action": "gift", "cards": [5, 6, 6]})
        bot.confirm_bot_decision()
        snap = bot.snapshot()
        self.assertEqual(snap["public"]["bot"][5], 1)
        self.assertEqual(snap["public"]["human"][6], 2)
        self.assertEqual(snap["phase"], "bot_draw")
        entry = snap["log"][0]
        self.assertEqual(entry["kind"], "respond_offer")
        self.assertEqual(entry["result"], 0)
        self.assertEqual(entry["offer"]["cards"], [5, 6, 6])
        self.assertNotIn("human_hand", entry["state"])
        self.assertIsInstance(entry["latency_ms"], float)
        with self.assertRaises(CommandError):
            bot.submit_action({"action": "gift", "cards": [6, 6, 6]})
        with self.assertRaises(CommandError):
            bot.choose_draw(0)
        self.assertEqual(bot.phase, "bot_draw")
        bot.choose_draw(5)
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "bot_action")
        self.assertIn(5, snap["hands"]["bot"])
        self.assertEqual(len(snap["log"]), 1)
        with self.assertRaises(CommandError):
            bot.choose_draw(4)
        bot.calculate_bot_action()
        bot.confirm_bot_decision()
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "human_choice")
        self.assertEqual(snap["pending"]["active"], "bot")
        self.assertEqual(snap["pending"]["cards"], [0, 1, 2])
        self.assertIn(5, snap["hands"]["bot"])
        self.assertEqual(snap["log"][1]["kind"], "choose_action")
        self.assertEqual(snap["log"][1]["result"], {"action": "gift", "cards": [0, 1, 2]})
        bot.submit_choice(1)
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "human_action")
        self.assertEqual(snap["public"]["human"][1], 1)
        self.assertEqual(snap["public"]["bot"][0], 1)
        self.assertEqual(snap["public"]["bot"][2], 1)
        self.assertEqual(len(snap["log"]), 2)
        bot.submit_action({"action": "secret"})
        self.assertEqual(bot.snapshot()["phase"], "bot_draw")
    def test_hidden_actions_and_secret_reveal_through_protocol(self):
        actions = [
            {"action": "gift", "cards": [0, 1, 2]},
            {"action": "competition", "groups": [[0, 1], [2, 5]]},
            {"action": "secret", "card": 5},
            {"action": "trade_off", "cards": [6, 6]},
        ]
        bot = self.session(actions=actions, choices=[2, 0])
        bot.submit_action({"action": "secret"})
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "bot_draw")
        self.assertTrue(snap["unknown"]["secret"])
        self.assertEqual(snap["history"][0]["cards"], [None])
        self.assertEqual(snap["log"], [])
        for view in ("bot", "opponent"):
            self.assertEqual(snap["box"][view]["total"], 15)
            self.assertEqual(snap["box"][view]["candidates"], [
                {"card": 6, "percent": 33, "count": 5},
                {"card": 5, "percent": 27, "count": 4},
                {"card": 3, "percent": 20, "count": 3},
                {"card": 4, "percent": 20, "count": 3},
            ])
            self.assertIsNone(snap["box"][view]["certain"])
        bot.choose_draw(5)
        self.assertEqual(bot.snapshot()["phase"], "bot_action")
        bot.calculate_bot_action()
        bot.confirm_bot_decision()
        bot.submit_choice(0)
        bot.submit_action({"action": "trade_off"})
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "bot_draw")
        self.assertEqual(snap["unknown"]["trade_off"], 2)
        self.assertEqual(snap["discards"]["human"], [])
        bot.choose_draw(5)
        bot.calculate_bot_action()
        bot.confirm_bot_decision()
        bot.submit_choice(1)
        bot.submit_action({"action": "gift", "cards": [6, 6, 5]})
        bot.confirm_bot_decision()
        bot.choose_draw(6)
        bot.calculate_bot_action()
        bot.confirm_bot_decision()
        bot.submit_action({"action": "competition", "groups": [[3, 4], [4, 5]]})
        bot.confirm_bot_decision()
        bot.choose_draw(6)
        bot.calculate_bot_action()
        bot.confirm_bot_decision()
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "reveal_secret")
        self.assertEqual(snap["marks"], [-1] * 7)
        self.assertEqual(snap["hands"]["human"], [3, 3, 4, 6])
        for view in ("bot", "opponent"):
            self.assertEqual(snap["box"][view]["total"], 4)
            self.assertEqual(snap["box"][view]["candidates"], [
                {"card": 3, "percent": 50, "count": 2},
                {"card": 4, "percent": 25, "count": 1},
                {"card": 6, "percent": 25, "count": 1},
            ])
            self.assertIsNone(snap["box"][view]["certain"])
        with self.assertRaises(CommandError):
            bot.submit_reveal(0)
        bot.submit_reveal(3)
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "setup")
        self.assertEqual(snap["round"], 2)
        self.assertEqual(snap["first_player"], 1)
        self.assertEqual(snap["marks"], [-1, 1, -1, -1, -1, -1, 0])
        self.assertEqual(snap["score"], [5, 2])
        self.assertEqual(snap["unknown"], {"secret": False, "trade_off": 0})
        for view in ("bot", "opponent"):
            self.assertEqual(snap["box"][view]["total"], 3)
            self.assertEqual(snap["box"][view]["candidates"], [
                {"card": 3, "percent": 34, "count": 1},
                {"card": 4, "percent": 33, "count": 1},
                {"card": 6, "percent": 33, "count": 1},
            ])
            self.assertIsNone(snap["box"][view]["certain"])
        bot.submit_bot_hand(BOT_HAND)
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "bot_draw")
        self.assertEqual(snap["unknown"], {"secret": False, "trade_off": 0})
        for view in ("bot", "opponent"):
            self.assertEqual(snap["box"][view]["total"], 15)
            self.assertEqual([item["card"] for item in snap["box"][view]["candidates"]], [6, 5, 3, 4])
            self.assertIsNone(snap["box"][view]["certain"])
    def test_explicit_opponent_secret_is_hidden_from_bot_but_not_from_opponent(self):
        bot = self.session()
        bot.submit_action({"action": "secret", "card": 6})
        snap = bot.snapshot()
        self.assertEqual(snap["box"]["bot"]["total"], 15)
        self.assertEqual(snap["box"]["opponent"]["total"], 14)
        bot_six = next(c for c in snap["box"]["bot"]["candidates"] if c["card"] == 6)
        opp_six = next(c for c in snap["box"]["opponent"]["candidates"] if c["card"] == 6)
        self.assertEqual(bot_six["count"], 5)
        self.assertEqual(opp_six["count"], 4)
        self.assertEqual(sum(c["percent"] for c in snap["box"]["bot"]["candidates"]), 100)
        self.assertEqual(sum(c["percent"] for c in snap["box"]["opponent"]["candidates"]), 100)

    def test_illegal_bot_action_stops_session_with_error(self):
        bot = self.session(actions=[{"action": "secret", "card": 6}], first_player=1)
        self.assertEqual(bot.phase, "bot_draw")
        bot.choose_draw(5)
        self.assertEqual(bot.snapshot()["phase"], "bot_action")
        bot.calculate_bot_action()
        bot.confirm_bot_decision()
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "error")
        self.assertIn("does not hold enough cards", snap["error"])
        self.assertIn("does not hold enough cards", snap["log"][0]["error"])
        self.assertIsNone(bot.proc)
    def test_invalid_setup_is_rejected_before_starting(self):
        with self.assertRaises(CommandError):
            DebugSession(self.spec([], []), str(ROOT), [0, 0, 0, 1, 1, 2])
        with self.assertRaises(CommandError):
            DebugSession(self.spec([], []), str(ROOT), BOT_HAND, first_player=5)

    def test_opponent_hand_count_tracks_turns_and_action_costs(self):
        bot = self.session(actions=[{"action": "secret", "card": 0}], first_player=0)
        self.assertEqual(bot.snapshot()["hand_counts"]["human"], 7)
        bot.submit_action({"action": "secret"})
        self.assertEqual(bot.snapshot()["hand_counts"]["human"], 6)
        bot.choose_draw(5)
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "bot_action")
        self.assertEqual(snap["hand_counts"]["human"], 6)
        bot.calculate_bot_action()
        bot.confirm_bot_decision()
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "human_action")
        self.assertEqual(snap["hand_counts"]["human"], 7)

class DebuggerFullGameTest(unittest.TestCase):
    def test_full_game_against_random_bot(self):
        registry = load_registry(ROOT / "bots.json")
        spec = select_bots(registry, ["random"])[0]
        bot = DebugSession(spec, str(ROOT), [5, 5, 5, 5, 6, 6], first_player=0)
        self.addCleanup(bot.close)
        for _ in range(600):
            snap = bot.snapshot()
            phase = snap["phase"]
            if phase == "game_over":
                break
            if phase == "bot_draw":
                bot.choose_draw(snap["hands"]["human"][0])
            elif phase == "bot_action":
                bot.calculate_bot_action()
            elif phase == "bot_decision":
                bot.confirm_bot_decision()
            elif phase == "human_action":
                bot.submit_action(self._human_action(snap))
            elif phase == "human_choice":
                bot.submit_choice(0)
            elif phase == "reveal_secret":
                bot.submit_reveal(snap["hands"]["human"][0])
            elif phase == "setup":
                bot.submit_bot_hand([5, 5, 5, 5, 6, 6])
            else:
                self.fail(f"unexpected phase {phase}: {snap['error']}")
        snap = bot.snapshot()
        self.assertEqual(snap["phase"], "game_over")
        self.assertIn(snap["winner"], (-1, 0, 1))
        self.assertTrue(snap["log"])
        self.assertTrue(all(entry["error"] is None for entry in snap["log"]))
        self.assertIsNone(bot.proc)

    @staticmethod
    def _human_action(snap):
        cards = snap["hands"]["human"]
        available = snap["available_actions"]
        if "secret" in available:
            return {"action": "secret"}
        if "trade_off" in available:
            return {"action": "trade_off"}
        if "gift" in available:
            return {"action": "gift", "cards": cards[:3]}
        return {"action": "competition", "groups": [cards[:2], cards[2:4]]}


if __name__ == "__main__":
    unittest.main()
