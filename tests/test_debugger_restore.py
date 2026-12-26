import json
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path

from debugger.session import DebugSession
from hanamikoji.codec import decode_json
from studio.server import create_server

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


class DebugRestoreTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.script = Path(self.temp.name) / "scripted_bot.py"
        self.script.write_text(SCRIPTED_BOT, encoding="utf-8")

    def spec(self, actions, choices):
        return {
            "name": "scripted",
            "command": [sys.executable, "-u", str(self.script),
                        json.dumps(actions), json.dumps(choices)],
        }

    def test_restored_session_matches_without_launching_bot(self):
        spec = self.spec([{"action": "gift", "cards": [0, 1, 2]}], [0])
        original = DebugSession(spec, str(ROOT), BOT_HAND, 0)
        self.addCleanup(original.close)
        original.submit_action({"action": "secret"})
        original.choose_draw(5)
        original.calculate_bot_action()
        original.confirm_bot_decision()
        snap = original.snapshot()
        restored = DebugSession.from_state(spec, str(ROOT), 2.0, decode_json(snap["state"]))
        self.addCleanup(restored.close)
        self.assertIsNone(restored.proc)
        self.assertEqual(restored.snapshot(), snap)
        restored.submit_choice(1)
        self.assertEqual(restored.snapshot()["phase"], "human_action")

    def test_restored_session_starts_bot_on_demand(self):
        spec = self.spec([{"action": "gift", "cards": [0, 1, 2]}], [0])
        original = DebugSession(spec, str(ROOT), BOT_HAND, 1)
        self.addCleanup(original.close)
        original.choose_draw(5)
        snap = original.snapshot()
        self.assertEqual(snap["phase"], "bot_action")
        restored = DebugSession.from_state(spec, str(ROOT), 2.0, decode_json(snap["state"]))
        self.addCleanup(restored.close)
        self.assertIsNone(restored.proc)
        restored.calculate_bot_action()
        restored.confirm_bot_decision()
        self.assertIsNotNone(restored.proc)
        self.assertEqual(restored.snapshot()["phase"], "human_choice")


class DebugRestoreHttpTest(unittest.TestCase):
    def setUp(self):
        self.server = create_server(ROOT / "bots.json", timeout=2.0, port=0)
        thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        thread.start()
        self.addCleanup(self._stop)
        self.base = f"http://127.0.0.1:{self.server.server_address[1]}"

    def _stop(self):
        self.server.shutdown()
        self.server.server_close()
        self.server.debugger.close_session()

    def request(self, method, path, body=None):
        data = None if body is None else json.dumps(body).encode("utf-8")
        request = urllib.request.Request(
            self.base + path, data=data, method=method,
            headers={"Content-Type": "application/json"} if data is not None else {},
        )
        try:
            with urllib.request.urlopen(request, timeout=10) as response:
                return response.status, json.loads(response.read())
        except urllib.error.HTTPError as error:
            return error.code, json.loads(error.read())

    def test_http_restore_recreates_exact_snapshot(self):
        status, data = self.request("POST", "/api/session",
                                    {"bot": "random", "hand": BOT_HAND, "first_player": 0})
        self.assertEqual(status, 200)
        self.request("POST", "/api/session/action", {"action": {"action": "secret"}})
        self.request("POST", "/api/session/draw", {"card": 5})
        status, data = self.request("POST", "/api/session/calculate", {})
        self.assertEqual(status, 200)
        snap = data["session"]
        self.request("DELETE", "/api/session")
        status, data = self.request("POST", "/api/session/restore", {"state": snap["state"]})
        self.assertEqual(status, 200)
        self.assertEqual(data["session"]["phase"], snap["phase"])
        self.assertEqual(data["session"]["history"], snap["history"])
        self.assertEqual(data["session"]["log"], snap["log"])
        self.assertEqual(data["session"]["state"], snap["state"])

    def test_http_restore_rejects_bad_tokens(self):
        status, data = self.request("POST", "/api/session/restore", {})
        self.assertEqual(status, 400)
        self.assertIn("state token", data["error"])
        status, data = self.request("POST", "/api/session/restore", {"state": "broken-token"})
        self.assertEqual(status, 400)
        self.assertIn("error", data)


if __name__ == "__main__":
    unittest.main()
