import json
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path

from review import load_log
from review.server import make_server

ROOT = Path(__file__).resolve().parent.parent
FIXTURE = ROOT / "tests" / "fixtures" / "bga-rematch.logs"
STASZEK = "84939614"


class ReviewHttpTest(unittest.TestCase):
    def setUp(self):
        log = load_log(FIXTURE)
        self.server = make_server(log, STASZEK, "127.0.0.1", 0)
        thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        thread.start()
        self.addCleanup(self._stop)
        self.base = f"http://127.0.0.1:{self.server.server_address[1]}"

    def _stop(self):
        self.server.shutdown()
        self.server.server_close()

    def test_api_returns_steps_and_cards_for_hero(self):
        with urllib.request.urlopen(self.base + "/api/log", timeout=5) as response:
            data = json.loads(response.read())
        self.assertEqual(data["hero"], STASZEK)
        self.assertEqual(len(data["steps"]), 63)
        self.assertEqual(len(data["cards"]), 7)
        self.assertEqual(data["steps"][0]["kind"], "round_start")
        pending = next(
            step["after"]["views"][STASZEK]["pending"]
            for step in data["steps"]
            if step["after"]["views"][STASZEK]["pending"]
        )
        self.assertIn(pending["offerer"], [player["id"] for player in data["players"]])

    def test_static_viewer_is_served(self):
        with urllib.request.urlopen(self.base + "/", timeout=5) as response:
            html = response.read().decode("utf-8")
        self.assertIn("Hanamikoji Review", html)
        with urllib.request.urlopen(self.base + "/app.js", timeout=5) as response:
            self.assertIn("api/log", response.read().decode("utf-8"))

    def test_missing_static_file_is_404(self):
        with self.assertRaises(urllib.error.HTTPError) as caught:
            urllib.request.urlopen(self.base + "/missing.js", timeout=5)
        self.assertEqual(caught.exception.code, 404)


if __name__ == "__main__":
    unittest.main()
