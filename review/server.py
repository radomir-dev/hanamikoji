"""Local read-only HTTP viewer for a parsed BGA log."""
from __future__ import annotations

import json
import mimetypes
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

WEB_DIR = Path(__file__).resolve().parent / "web"

CARDS = [
    {"value": 2, "color": "fioletowa", "item": "Flet"},
    {"value": 2, "color": "czerwona", "item": "Wachlarz"},
    {"value": 2, "color": "żółta", "item": "Zwój"},
    {"value": 3, "color": "pomarańczowa", "item": "Shamisen"},
    {"value": 3, "color": "niebieska", "item": "Parasol"},
    {"value": 4, "color": "zielona", "item": "Herbata"},
    {"value": 5, "color": "różowa", "item": "Kwiaty"},
]
ACTIONS = [
    {"key": "secret", "label": "Sekret", "cards": 1},
    {"key": "trade_off", "label": "Eliminacja", "cards": 2},
    {"key": "gift", "label": "Kompromis", "cards": 3},
    {"key": "competition", "label": "Podwójny Podarunek", "cards": 4},
]


def payload_for(log: dict, hero: str, evaluation: dict | None = None) -> dict:
    return {
        "players": log["players"],
        "hero": hero,
        "cards": CARDS,
        "actions": ACTIONS,
        "rounds": log["rounds"],
        "steps": log["steps"],
        "final": log["final"],
        "evaluation": evaluation,
    }


def make_server(log: dict, hero: str, host: str, port: int,
                evaluation: dict | None = None) -> ThreadingHTTPServer:
    payload = payload_for(log, hero, evaluation)
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, format: str, *args) -> None:
            pass

        def _send(self, status: int, data: bytes, content_type: str) -> None:
            self.send_response(status)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self) -> None:
            path = urlparse(self.path).path
            if path == "/api/log":
                self._send(200, body, "application/json; charset=utf-8")
                return
            name = "index.html" if path == "/" else path.lstrip("/")
            file = (WEB_DIR / name).resolve()
            if WEB_DIR.resolve() not in file.parents or not file.is_file():
                self._send(404, b"not found", "text/plain; charset=utf-8")
                return
            content_type = mimetypes.guess_type(str(file))[0] or "application/octet-stream"
            if content_type.startswith("text/") or content_type in ("application/javascript",):
                content_type += "; charset=utf-8"
            self._send(200, file.read_bytes(), content_type)

    return ThreadingHTTPServer((host, port), Handler)
