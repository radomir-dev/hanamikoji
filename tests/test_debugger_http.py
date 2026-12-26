import json
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path

from studio.debugger import DebuggerState, load_standings
from studio.server import create_server

ROOT = Path(__file__).resolve().parent.parent
BOT_HAND = [0, 0, 1, 1, 2, 2]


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
        self.server.debugger.close_session()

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
        status, data = self.request("POST", "/api/session/undo", {})
        self.assertEqual(status, 200)
        self.assertEqual(data["session"]["phase"], "human_action")
        self.assertIsNone(data["session"]["notice"])
        self.assertFalse(data["session"]["can_undo"])
        status, data = self.request("POST", "/api/session/undo", {})
        self.assertEqual(status, 400)
        self.assertIn("nie ma czego cofnąć", data["error"])
        status, data = self.request("POST", "/api/session/calculate", {})
        self.assertEqual(status, 400)
        self.assertIn("not waiting to calculate", data["error"])
        status, data = self.request("POST", "/api/session/action", {"action": {"action": "secret", "card": 5}})
        self.assertEqual(status, 200)
        status, data = self.request("POST", "/api/session/draw", {"card": 5})
        self.assertEqual(status, 200)
        self.assertEqual(data["session"]["phase"], "bot_action")
        self.assertIn(5, data["session"]["hands"]["bot"])
        self.assertEqual(data["session"]["log"], [])
        status, data = self.request("POST", "/api/session/calculate", {})
        self.assertEqual(status, 200)
        self.assertNotEqual(data["session"]["phase"], "bot_action")
        self.assertEqual(len(data["session"]["log"]), 1)
        self.assertEqual(data["session"]["log"][0]["kind"], "choose_action")
        status, data = self.request("DELETE", "/api/session")
        self.assertEqual(data["session"], None)
        with urllib.request.urlopen(self.base + "/", timeout=5) as response:
            html = response.read().decode("utf-8")
        self.assertIn("Hanamikoji", html)
        self.assertIn("Hanamikoji", html)
        with urllib.request.urlopen(self.base + "/debugger", timeout=5) as response:
            self.assertIn("Hanamikoji", response.read().decode("utf-8"))


class BotStandingsTest(unittest.TestCase):
    def test_bots_sorted_by_win_rate_with_results(self):
        registry = [{"name": "alpha"}, {"name": "beta"}, {"name": "gamma"}]
        state = DebuggerState(registry, "/nonexistent", 1.0)
        state.results = {"alpha": {"wins": 1, "games": 4}, "beta": {"wins": 3, "games": 4}}
        bots = state.bots()
        self.assertEqual([bot["name"] for bot in bots], ["beta", "alpha", "gamma"])
        self.assertEqual((bots[0]["wins"], bots[0]["games"]), (3, 4))
        self.assertIsNone(bots[2]["wins"])
        self.assertIsNone(bots[2]["games"])

    def test_load_standings_counts_games_and_skips_bad_rows(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "standings.csv"
            path.write_text(
                "name,points,wins,draws,losses,forfeits\n"
                "alpha,3,3,0,1,0\n"
                "beta,1.5,1,1,2,0\n"
                "bad,x,y,z,0,0\n",
                encoding="utf-8",
            )
            results = load_standings(path)
        self.assertEqual(results, {"alpha": {"wins": 3, "games": 4}, "beta": {"wins": 1, "games": 4}})

    def test_load_standings_missing_file(self):
        self.assertEqual(load_standings(Path("/nonexistent/standings.csv")), {})


if __name__ == "__main__":
    unittest.main()
