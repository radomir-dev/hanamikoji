import json
import threading
import unittest
import urllib.error
import urllib.parse
import urllib.request

from play.session import PlaySession
from review import log_from_raw
from studio.server import create_server
from tests.test_play import ROOT, dumb_bot


def run_bots_session(session: PlaySession) -> dict:
    steps = 0
    while session.phase() not in ("game_over", "error") and steps < 1000:
        steps += 1
        phase = session.phase()
        if phase == "bot_turn":
            session.step()
        elif phase == "round_end":
            session.next_round()
        else:
            raise AssertionError(f"unexpected phase: {phase}")
    return session.snapshot()


class PlayBotsSessionTest(unittest.TestCase):
    def test_two_bots_play_and_keep_reviewable_log(self):
        opponent = {**dumb_bot(), "name": "dumb2"}
        session = PlaySession(
            dumb_bot(), str(ROOT), first_player=1, timeout=5.0, seed=4, opponent_spec=opponent
        )
        self.assertEqual(session.phase(), "bot_turn")
        snapshot = session.snapshot()
        self.assertEqual(snapshot["mode"], "bots")
        self.assertEqual(snapshot["opponent"]["name"], "dumb2")
        self.assertEqual(snapshot["hand"], [])
        self.assertEqual(snapshot["discards"], [])
        self.assertIsNone(snapshot["secret"])
        snapshot = run_bots_session(session)
        self.assertEqual(snapshot["phase"], "game_over")
        self.assertIsNotNone(snapshot["log"])
        seats = {entry.get("seat") for entry in session.bot_decisions}
        self.assertEqual(seats, {0, 1})
        review_log = log_from_raw(session.raw_log)
        self.assertEqual([player["name"] for player in review_log["players"]], ["dumb", "dumb2"])
        self.assertGreater(len(review_log["steps"]), 0)
        self.assertEqual(session.raw_log["mode"], "bots")

    def test_spectator_reveal_exposes_all_cards_without_changing_bot_views(self):
        session = PlaySession(
            dumb_bot(),
            str(ROOT),
            first_player=0,
            timeout=5.0,
            seed=5,
            store_dir=self.store,
            opponent_spec={**dumb_bot(), "name": "dumb2"},
        )
        saw_unmasked = False
        for _ in range(200):
            snapshot = session.snapshot()
            spectator = snapshot["spectator"]
            game = session.game
            self.assertEqual(spectator["hands"], [sorted(game.hands[0]), sorted(game.hands[1])])
            self.assertEqual(spectator["secrets"], game.secrets)
            self.assertEqual(spectator["discards"], [sorted(game.discards[0]), sorted(game.discards[1])])
            self.assertEqual(game.view(0)["hand"], game.hands[0])
            for entry in snapshot["history"]:
                if entry["action"] in ("secret", "trade_off"):
                    self.assertTrue(all(card is None for card in entry["cards"]))
            for entry in spectator["history"]:
                if entry["action"] in ("secret", "trade_off"):
                    self.assertTrue(all(card is not None for card in entry["cards"]))
                    saw_unmasked = True
            if session.phase() == "game_over":
                break
            if session.phase() == "bot_turn":
                session.step()
            else:
                session.next_round()
        self.assertTrue(saw_unmasked)
        session.close()

    def test_spectator_history_masks_both_players_hidden_actions(self):
        session = PlaySession(
            dumb_bot(),
            str(ROOT),
            first_player=0,
            timeout=5.0,
            seed=5,
            opponent_spec={**dumb_bot(), "name": "dumb2"},
        )
        masked = []
        for _ in range(200):
            snapshot = session.snapshot()
            for entry in snapshot["history"]:
                if entry["action"] in ("secret", "trade_off"):
                    masked.append(entry["seat"])
                    self.assertTrue(all(card is None for card in entry["cards"]))
            if session.phase() == "game_over":
                break
            if session.phase() == "bot_turn":
                session.step()
            else:
                session.next_round()
        self.assertTrue(any(seat == 1 for seat in masked))
        session.close()


class PlayBotsHttpTest(unittest.TestCase):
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

    def test_bots_game_runs_through_step_endpoint(self):
        body = {"bot": "random", "opponent": "random", "first_player": 1, "seed": 1}
        status, data = self.request("POST", "/api/play", body)
        self.assertEqual(status, 200)
        session = data["session"]
        self.assertEqual(session["mode"], "bots")
        self.assertEqual(session["phase"], "bot_turn")
        self.assertEqual(session["opponent"]["name"], "random")
        for _ in range(500):
            if session["phase"] == "bot_turn":
                status, data = self.request("POST", "/api/play/step", {})
                self.assertEqual(status, 200)
                session = data["session"]
            elif session["phase"] == "round_end":
                status, data = self.request("POST", "/api/play/round", {})
                self.assertEqual(status, 200)
                session = data["session"]
            else:
                break
        self.assertEqual(session["phase"], "game_over")
        self.assertIsNotNone(session["log"])
        status, data = self.request("POST", "/api/play/step", {})
        self.assertEqual(status, 400)
        with urllib.request.urlopen(self.base + session["log"]["download_url"], timeout=10) as response:
            raw = json.loads(response.read())
        self.assertEqual(raw["format"], "hanamikoji-play")
        status, data = self.request("POST", "/api/log", raw)
        self.assertEqual(status, 200)
        self.assertEqual(data["hero"], data["players"][0]["id"])
        query = urllib.parse.parse_qs(urllib.parse.urlparse(session["log"]["review_url"]).query)
        status, data = self.request("POST", "/api/log", {"token": query["log"][0]})
        self.assertEqual(status, 200)
        status, error = self.request("GET", "/api/logs")
        self.assertEqual(status, 404)
        status, data = self.request("DELETE", "/api/play")
        self.assertEqual(status, 200)
        self.assertIsNone(data["session"])

    def test_unknown_opponent_is_rejected(self):
        status, data = self.request("POST", "/api/play", {"bot": "random", "opponent": "missing"})
        self.assertEqual(status, 400)
        self.assertIn("unknown bot", data["error"])


if __name__ == "__main__":
    unittest.main()
