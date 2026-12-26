import json
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path

from debugger.server import create_server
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
        bot.submit_action({"action": "gift", "cards": [6, 6, 6]})
        snap = bot.snapshot()
        self.assertEqual(snap["public"]["bot"][6], 1)
        self.assertEqual(snap["public"]["human"][6], 2)
        self.assertEqual(snap["phase"], "bot_draw")
        entry = snap["log"][0]
        self.assertEqual(entry["kind"], "respond_offer")
        self.assertEqual(entry["result"], 0)
        self.assertEqual(entry["offer"]["cards"], [6, 6, 6])
        self.assertNotIn("human_hand", entry["state"])
        self.assertIsInstance(entry["latency_ms"], float)
        with self.assertRaises(CommandError):
            bot.submit_action({"action": "secret", "card": 6})
        with self.assertRaises(CommandError):
            bot.choose_draw(0)
        self.assertEqual(bot.phase, "bot_draw")
        bot.choose_draw(5)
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
        bot.submit_action({"action": "secret", "card": 6})
        self.assertEqual(bot.snapshot()["phase"], "bot_draw")
    def test_illegal_bot_action_stops_session_with_error(self):
        bot = self.session(actions=[{"action": "secret", "card": 6}], first_player=1)
        self.assertEqual(bot.phase, "bot_draw")
        bot.choose_draw(5)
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
            elif phase == "human_action":
                bot.submit_action(self._human_action(snap))
            elif phase == "human_choice":
                bot.submit_choice(0)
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
            return {"action": "secret", "card": cards[0]}
        if "trade_off" in available:
            return {"action": "trade_off", "cards": cards[:2]}
        if "gift" in available:
            return {"action": "gift", "cards": cards[:3]}
        return {"action": "competition", "groups": [cards[:2], cards[2:4]]}


class DebuggerHttpTest(unittest.TestCase):
    def setUp(self):
        self.server = create_server(ROOT / "bots.json", timeout=2.0, port=0)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.addCleanup(self._stop)
        self.base = f"http://127.0.0.1:{self.server.server_address[1]}"

    def _stop(self):
        self.server.shutdown()
        self.server.server_close()
        self.server.state.close_session()

    def request(self, method, path, body=None):
        data = None if body is None else json.dumps(body).encode("utf-8")
        request = urllib.request.Request(
            self.base + path, data=data, method=method,
            headers={"Content-Type": "application/json"} if data is not None else {},
        )
        try:
            with urllib.request.urlopen(request, timeout=5) as response:
                return response.status, json.loads(response.read())
        except urllib.error.HTTPError as error:
            return error.code, json.loads(error.read())

    def test_session_commands_and_errors(self):
        status, data = self.request("GET", "/api/bots")
        self.assertEqual(status, 200)
        self.assertIn("random", [bot["name"] for bot in data["bots"]])
        status, data = self.request("POST", "/api/session", {"bot": "random", "hand": BOT_HAND, "first_player": 0})
        self.assertEqual(status, 200)
        self.assertEqual(data["session"]["phase"], "human_action")
        self.assertEqual(data["session"]["bot"]["name"], "random")
        status, data = self.request("POST", "/api/session/draw", {"card": 5})
        self.assertEqual(status, 400)
        self.assertIn("not drawing", data["error"])
        status, data = self.request("POST", "/api/session/action", {"action": {"action": "secret", "card": 5}})
        self.assertEqual(status, 200)
        self.assertEqual(data["session"]["phase"], "bot_draw")
        status, data = self.request("POST", "/api/session", {"bot": "random", "hand": [0, 0, 0, 1, 1, 2]})
        self.assertEqual(status, 400)
        status, data = self.request("GET", "/api/session")
        self.assertEqual(data["session"]["phase"], "bot_draw")
        status, data = self.request("DELETE", "/api/session")
        self.assertEqual(data["session"], None)
        with urllib.request.urlopen(self.base + "/", timeout=5) as response:
            self.assertIn("Hanamikoji Debugger", response.read().decode("utf-8"))


if __name__ == "__main__":
    unittest.main()
