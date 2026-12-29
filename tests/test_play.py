import json
import sys
import threading
import unittest
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

from hanamikoji.registry import load_registry
from play.session import PlaySession
from review import log_from_raw
from review.sim import legal_actions, legal_choices
from studio.server import create_server

ROOT = Path(__file__).resolve().parent.parent


def registry_by_name():
    return {entry["name"]: entry for entry in load_registry(ROOT / "bots.json")}


DUMB_BOT_SCRIPT = f"""
import sys
sys.path.insert(0, {str(ROOT)!r})
from hanamikoji.botlib import serve
def act(state):
    name = state["actions_available"][0]
    hand = sorted(state["hand"])
    if name == "secret": return {{"action": "secret", "card": hand[0]}}
    if name == "trade_off": return {{"action": "trade_off", "cards": hand[:2]}}
    if name == "gift": return {{"action": "gift", "cards": hand[:3]}}
    return {{"action": "competition", "groups": [hand[:2], hand[2:4]]}}
def offer(state, offer):
    return 0
if __name__ == "__main__":
    serve("dumb", "1", act, offer)
"""


def dumb_bot():
    return {"name": "dumb", "command": [sys.executable, "-c", DUMB_BOT_SCRIPT]}


def play_as_human(session: PlaySession) -> dict:
    steps = 0
    while session.phase() not in ("game_over", "error") and steps < 1000:
        steps += 1
        phase = session.phase()
        if phase == "human_action":
            session.submit_action(legal_actions(session.game, 1)[0])
        elif phase == "human_choice":
            session.submit_choice(legal_choices(session.game, 1)[0])
        elif phase == "round_end":
            session.next_round()
        else:
            raise AssertionError(f"unexpected phase: {phase}")
    return session.snapshot()


class PlaySessionTest(unittest.TestCase):
    def test_human_win_keeps_reviewable_log_in_memory(self):
        session = PlaySession(dumb_bot(), str(ROOT), first_player=0, timeout=5.0, seed=3)
        snapshot = play_as_human(session)
        self.assertEqual(snapshot["phase"], "game_over")
        self.assertEqual(snapshot["winner"], "human")
        self.assertIsNotNone(snapshot["log"])
        self.assertTrue(snapshot["log"]["human_won"])
        self.assertTrue(snapshot["log"]["id"].startswith("play-"))
        self.assertEqual(snapshot["log"]["download_url"], "/api/play/log")
        self.assertIn("log=", snapshot["log"]["review_url"])
        review_log = log_from_raw(session.raw_log)
        self.assertEqual(review_log["players"], [{"id": "bot", "name": "dumb"}, {"id": "human", "name": "Ty"}])
        self.assertGreater(len(review_log["rounds"]), 1)
        self.assertGreater(len(review_log["steps"]), 0)
        self.assertEqual(review_log["final"]["winner"], 1)
        self.assertGreater(len(session.bot_decisions), 0)
        self.assertTrue(all("latency_ms" in entry for entry in session.bot_decisions))

    def test_snapshot_hides_opponent_secret_and_discards_before_reveal(self):
        session = PlaySession(
            registry_by_name()["random"], str(ROOT), first_player=0, timeout=5.0, seed=1
        )
        snapshot = session.snapshot()
        for hidden_key in ("hands", "removed", "secrets"):
            self.assertNotIn(hidden_key, snapshot)
        self.assertIsNone(snapshot["revealed_secrets"])
        for entry in snapshot["history"]:
            if entry["seat"] == 0 and entry["action"] in ("secret", "trade_off"):
                self.assertTrue(all(card is None for card in entry["cards"]))
        session.close()

    def test_bot_starting_first_resolves_its_turn_before_human_action(self):
        session = PlaySession(
            registry_by_name()["random"], str(ROOT), first_player=1, timeout=5.0, seed=1
        )
        snapshot = session.snapshot()
        self.assertIn(snapshot["phase"], ("human_action", "human_choice"))
        self.assertEqual(snapshot["match_first_player"], 1)
        session.close()


class PlayHttpTest(unittest.TestCase):
    def setUp(self):
        self.server = create_server(ROOT / "bots.json", timeout=5.0, port=0)
        thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        thread.start()
        self.addCleanup(self._stop)
        self.base = f"http://127.0.0.1:{self.server.server_address[1]}"

    def _stop(self):
        self.server.shutdown()
        self.server.server_close()
        self.server.debugger.close_session()
        self.server.play.close_session()

    def request(self, method, path, body=None):
        data = None if body is None else json.dumps(body).encode("utf-8")
        request = urllib.request.Request(
            self.base + path,
            data=data,
            method=method,
            headers={"Content-Type": "application/json"} if data is not None else {},
        )
        try:
            with urllib.request.urlopen(request, timeout=20) as response:
                return response.status, json.loads(response.read())
        except urllib.error.HTTPError as error:
            return error.code, json.loads(error.read())

    def test_play_endpoints(self):
        status, data = self.request("POST", "/api/play", {"bot": "random", "first_player": 0, "seed": 1})
        self.assertEqual(status, 200)
        self.assertEqual(data["session"]["phase"], "human_action")
        status, data = self.request("GET", "/api/play")
        self.assertEqual(status, 200)
        self.assertEqual(data["session"]["phase"], "human_action")
        status, data = self.request("POST", "/api/play/action", {"action": {"action": "nope"}})
        self.assertEqual(status, 400)
        self.assertIn("unknown action", data["error"])
        status, data = self.request("DELETE", "/api/play")
        self.assertEqual(status, 200)
        self.assertIsNone(data["session"])
        with urllib.request.urlopen(self.base + "/play", timeout=5) as response:
            self.assertIn("Hanamikoji", response.read().decode("utf-8"))

    def test_play_log_review_url_token_opens_in_reviewer(self):
        session = PlaySession(
            registry_by_name()["random"], str(ROOT), first_player=0, timeout=5.0, seed=1
        )
        snapshot = play_as_human(session)
        query = urllib.parse.parse_qs(urllib.parse.urlparse(snapshot["log"]["review_url"]).query)
        token = query["log"][0]
        status, data = self.request("POST", "/api/log", {"token": token})
        self.assertEqual(status, 200)
        self.assertEqual(data["hero"], "bot")
        self.assertGreater(len(data["steps"]), 0)

    def test_play_log_endpoint_returns_404_without_game(self):
        status, data = self.request("GET", "/api/play/log")
        self.assertEqual(status, 404)
        self.assertIn("error", data)


if __name__ == "__main__":
    unittest.main()
