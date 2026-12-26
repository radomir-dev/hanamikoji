"""Unified HTTP server for the Hanamikoji debugger and reviewer."""
from __future__ import annotations

import json
import mimetypes
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

from hanamikoji.registry import load_registry
from hanamikoji.validation import IllegalMove
from review.bga_index import BgaLogError

from debugger.session import CommandError

from .debugger import DebuggerState
from .review import ReviewState

WEB_DIR = Path(__file__).resolve().parent.parent / "web"
MAX_BODY_BYTES = 16 * 1024 * 1024
SPA_ROUTES = {"/", "/debugger", "/reviewer", "/review"}


class StudioServer(ThreadingHTTPServer):
    daemon_threads = True
    debugger: DebuggerState
    review: ReviewState
    web_dir: Path


class Handler(BaseHTTPRequestHandler):
    server: StudioServer

    def log_message(self, format: str, *args) -> None:
        pass

    def _send(self, status: int, body: bytes, content_type: str) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _json(self, status: int, payload: object) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self._send(status, body, "application/json; charset=utf-8")

    def _error(self, status: int, message: str) -> None:
        self._json(status, {"error": message})

    def _body(self) -> dict:
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError as exc:
            raise CommandError("invalid Content-Length") from exc
        if length < 0 or length > MAX_BODY_BYTES:
            raise CommandError("request body is too large")
        try:
            data = json.loads(self.rfile.read(length) or b"{}")
        except (json.JSONDecodeError, UnicodeDecodeError) as exc:
            raise CommandError("invalid JSON body") from exc
        if not isinstance(data, dict):
            raise CommandError("JSON body must be an object")
        return data

    def _load_log(self, data: dict) -> dict:
        raw = data
        player = None
        if "data" not in data and ("log" in data or "content" in data):
            player = data.get("player")
            raw = data.get("log", data.get("content"))
        return self.server.review.load_raw(raw, player)

    def do_GET(self) -> None:
        route = urlparse(self.path).path
        if route == "/api/bots":
            self._json(200, {"bots": self.server.debugger.bots()})
        elif route == "/api/session":
            self._json(200, {"session": self.server.debugger.snapshot()})
        elif route == "/api/log":
            payload = self.server.review.current()
            if payload is None:
                self._error(404, "no log loaded")
            else:
                self._json(200, payload)
        elif route.startswith("/api/"):
            self._error(404, "not found")
        else:
            self._static(route)

    def do_POST(self) -> None:
        route = urlparse(self.path).path
        try:
            data = self._body()
            if route == "/api/session":
                self._json(200, {"session": self.server.debugger.start_session(data)})
            elif route.startswith("/api/session/"):
                name = route.removeprefix("/api/session/")
                self._json(200, {"session": self.server.debugger.command(name, data)})
            elif route == "/api/log":
                self._json(200, self._load_log(data))
            else:
                self._error(404, "not found")
        except (CommandError, IllegalMove, BgaLogError) as exc:
            self._error(400, str(exc))

    def do_DELETE(self) -> None:
        if urlparse(self.path).path == "/api/session":
            self.server.debugger.close_session()
            self._json(200, {"session": None})
        else:
            self._error(404, "not found")

    def _serve_file(self, path: Path) -> None:
        content_type = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        if content_type.startswith("text/") or content_type in ("application/javascript", "text/javascript"):
            content_type += "; charset=utf-8"
        self._send(200, path.read_bytes(), content_type)

    def _static(self, route: str) -> None:
        root = self.server.web_dir.resolve()
        relative = "index.html" if route == "/" else route.lstrip("/")
        path = (root / relative).resolve()
        if root in path.parents and path.is_file():
            self._serve_file(path)
            return
        index = root / "index.html"
        if (route in SPA_ROUTES or "." not in Path(route).name) and index.is_file():
            self._serve_file(index)
            return
        self._error(404, "not found")


def create_server(registry_path: Path, timeout: float = 2.0, host: str = "127.0.0.1",
                  port: int = 8765,
                  review: tuple[dict, str, dict | None] | None = None) -> StudioServer:
    path = registry_path.resolve()
    registry = load_registry(path)
    server = StudioServer((host, port), Handler)
    server.debugger = DebuggerState(registry, str(path.parent), timeout)
    if review is not None:
        log, hero, evaluation = review
        server.review = ReviewState(log, hero, evaluation)
    else:
        server.review = ReviewState()
    server.web_dir = WEB_DIR.resolve()
    return server
