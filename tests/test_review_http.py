import json
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path

from review import load_log
from studio.server import create_server

ROOT = Path(__file__).resolve().parent.parent
FIXTURE = ROOT / "tests" / "fixtures" / "bga-rematch.logs"
STASZEK = "84939614"


class ReviewHttpTest(unittest.TestCase):
    def setUp(self):
        log = load_log(FIXTURE)
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.server = create_server(
            ROOT / "bots.json", port=0, review=(log, STASZEK, None),
            logs_dir=Path(self.tmp.name),
        )
        thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        thread.start()
        self.addCleanup(self._stop)
        self.base = f"http://127.0.0.1:{self.server.server_address[1]}"

    def _stop(self):
        self.server.shutdown()
        self.server.server_close()
        self.server.debugger.close_session()

    def get_json(self, path):
        try:
            with urllib.request.urlopen(self.base + path, timeout=10) as response:
                return response.status, json.loads(response.read())
        except urllib.error.HTTPError as error:
            return error.code, json.loads(error.read())

    def post_json(self, path, payload):
        request = urllib.request.Request(
            self.base + path, data=json.dumps(payload).encode("utf-8"), method="POST",
            headers={"Content-Type": "application/json"},
        )
        try:
            with urllib.request.urlopen(request, timeout=10) as response:
                return response.status, json.loads(response.read())
        except urllib.error.HTTPError as error:
            return error.code, json.loads(error.read())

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
        self.assertIn("Hanamikoji", html)
        with urllib.request.urlopen(self.base + "/reviewer", timeout=5) as response:
            self.assertIn("Hanamikoji", response.read().decode("utf-8"))

    def test_upload_raw_log_json(self):
        payload = json.loads(FIXTURE.read_text(encoding="utf-8"))
        status, data = self.post_json("/api/log", payload)
        self.assertEqual(status, 200)
        self.assertEqual(data["hero"], data["players"][0]["id"])
        self.assertEqual(len(data["steps"]), 63)

    def test_upload_log_as_json_text(self):
        content = FIXTURE.read_text(encoding="utf-8")
        status, data = self.post_json("/api/log", {"log": content})
        self.assertEqual(status, 200)
        first_player = data["players"][0]["id"]
        self.assertEqual(data["hero"], first_player)
        self.assertEqual(len(data["steps"]), 63)

    def test_upload_rejects_invalid_log(self):
        status, data = self.post_json("/api/log", {"data": {"logs": []}})
        self.assertEqual(status, 400)
        self.assertIn("error", data)
        status, data = self.post_json("/api/log", {"log": "{not json"})
        self.assertEqual(status, 400)
        self.assertIn("JSON", data["error"])

    def test_source_token_restores_log(self):
        raw = json.loads(FIXTURE.read_text(encoding="utf-8"))
        status, data = self.post_json("/api/log", raw)
        self.assertEqual(status, 200)
        token = data.get("source")
        self.assertTrue(token)
        status, restored = self.post_json("/api/log", {"token": token})
        self.assertEqual(status, 200)
        self.assertEqual(len(restored["steps"]), 63)
        self.assertEqual(restored["source"], token)
        status, error = self.post_json("/api/log", {"token": token[:-2] + "zz"})
        self.assertEqual(status, 400)
        self.assertIn("error", error)

    def test_upload_saves_and_deduplicates_log(self):
        raw = json.loads(FIXTURE.read_text(encoding="utf-8"))
        status, first = self.post_json("/api/log", raw)
        self.assertEqual(status, 200)
        self.assertEqual(first["stored"], {"id": "table-968845101", "duplicate": False})
        status, second = self.post_json("/api/log", raw)
        self.assertEqual(status, 200)
        self.assertEqual(second["stored"], {"id": "table-968845101", "duplicate": True})
        status, listing = self.get_json("/api/logs")
        self.assertEqual(status, 200)
        self.assertEqual(listing["logs"], [{
            "id": "table-968845101",
            "table_id": "968845101",
            "players": ["JasJones123", "staszek_alcatraz"],
        }])

    def test_opens_saved_log_by_id(self):
        raw = json.loads(FIXTURE.read_text(encoding="utf-8"))
        self.post_json("/api/log", raw)
        status, data = self.post_json("/api/log", {"id": "table-968845101"})
        self.assertEqual(status, 200)
        self.assertEqual(len(data["steps"]), 63)
        self.assertEqual(data["hero"], data["players"][0]["id"])
        status, error = self.post_json("/api/log", {"id": "table-0"})
        self.assertEqual(status, 400)
        self.assertIn("unknown log", error["error"])

    def test_long_request_line_is_served(self):
        url = self.base + "/reviewer?log=" + ("x" * 70000)
        with urllib.request.urlopen(url, timeout=5) as response:
            self.assertIn("Hanamikoji", response.read().decode("utf-8"))

    def test_missing_static_file_is_404(self):
        with self.assertRaises(urllib.error.HTTPError) as caught:
            urllib.request.urlopen(self.base + "/missing.js", timeout=5)
        self.assertEqual(caught.exception.code, 404)


if __name__ == "__main__":
    unittest.main()
