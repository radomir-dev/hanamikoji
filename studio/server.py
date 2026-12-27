"""Unified HTTP server for the Hanamikoji debugger and reviewer."""
from __future__ import annotations

import json
import mimetypes
import threading
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

from hanamikoji.registry import load_registry
from hanamikoji.validation import IllegalMove
from hanamikoji.codec import CodecError
from play.session import PlayError
from review.bga_index import BgaLogError

from debugger.session import CommandError

from .debugger import DebuggerState
from .play import PlayState
from .review import ReviewState

WEB_DIR = Path(__file__).resolve().parent.parent / "web"
MAX_BODY_BYTES = 16 * 1024 * 1024
SPA_ROUTES = {"/", "/debugger", "/reviewer", "/review", "/play"}


class StudioServer(ThreadingHTTPServer):
    daemon_threads = True
    debugger: DebuggerState
    review: ReviewState
    play: PlayState
    web_dir: Path


class Handler(BaseHTTPRequestHandler):
    server: StudioServer
    MAX_REQUEST_LINE = 256 * 1024

    def log_message(self, format: str, *args) -> None:
        pass

    def handle_one_request(self) -> None:
        try:
            self.raw_requestline = self.rfile.readline(self.MAX_REQUEST_LINE + 1)
            if len(self.raw_requestline) > self.MAX_REQUEST_LINE:
                self.requestline = ""
                self.request_version = ""
                self.command = ""
                self.send_error(HTTPStatus.REQUEST_URI_TOO_LONG)
                return
            if not self.raw_requestline:
                self.close_connection = True
                return
            if not self.parse_request():
                return
            method_name = "do_" + self.command
            if not hasattr(self, method_name):
                self.send_error(HTTPStatus.NOT_IMPLEMENTED, f"Unsupported method ({self.command!r})")
                return
            getattr(self, method_name)()
            self.wfile.flush()
        except TimeoutError as exc:
            self.log_error("Request timed out: %r", exc)
            self.close_connection = True

    def _send(self, status: int, body: bytes, content_type: str, headers: dict | None = None) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        for name, value in (headers or {}).items():
            self.send_header(name, value)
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
        player = data.get("player")
        if "token" in data:
            return self.server.review.load_token(data.get("token"), player)
        if "id" in data and "data" not in data and "log" not in data and "content" not in data:
            return self.server.review.load_stored(data.get("id"), player)
        raw = data
        if "data" not in data and ("log" in data or "content" in data):
            raw = data.get("log", data.get("content"))
        return self.server.review.load_raw(raw, player)

    def do_GET(self) -> None:
        route = urlparse(self.path).path
        if route == "/api/bots":
            self._json(200, {"bots": self.server.debugger.bots()})
        elif route == "/api/session":
            self._json(200, {"session": self.server.debugger.snapshot()})
        elif route == "/api/play":
            self._json(200, {"session": self.server.play.snapshot()})
        elif route == "/api/play/log":
            payload = self.server.play.log_payload()
            if payload is None:
                self._error(404, "no saved game log")
            else:
                body = json.dumps(payload, ensure_ascii=False, indent=2).encode("utf-8")
                self._send(
                    200,
                    body,
                    "application/json; charset=utf-8",
                    {"Content-Disposition": 'attachment; filename="hanamikoji-play.json"'},
                )
        elif route == "/api/log":
            payload = self.server.review.current()
            if payload is None:
                self._error(404, "no log loaded")
            else:
                self._json(200, payload)
        elif route == "/api/logs":
            self._json(200, {"logs": self.server.review.logs()})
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
            elif route == "/api/session/restore":
                self._json(200, {"session": self.server.debugger.restore_session(data.get("state"))})
            elif route.startswith("/api/session/"):
                name = route.removeprefix("/api/session/")
                self._json(200, {"session": self.server.debugger.command(name, data)})
            elif route == "/api/play":
                self._json(200, {"session": self.server.play.start(data)})
            elif route == "/api/play/action":
                self._json(200, {"session": self.server.play.action(data)})
            elif route == "/api/play/choice":
                self._json(200, {"session": self.server.play.choice(data)})
            elif route == "/api/play/round":
                self._json(200, {"session": self.server.play.next_round()})
            elif route == "/api/play/step":
                self._json(200, {"session": self.server.play.step()})
            elif route == "/api/log":
                self._json(200, self._load_log(data))
            else:
                self._error(404, "not found")
        except (CommandError, PlayError, IllegalMove, BgaLogError, CodecError) as exc:
            self._error(400, str(exc))

    def do_DELETE(self) -> None:
        route = urlparse(self.path).path
        if route == "/api/session":
            self.server.debugger.close_session()
            self._json(200, {"session": None})
        elif route == "/api/play":
            self.server.play.close_session()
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
                  port: int = 8791,
                  review: tuple[dict, str, dict | None] | None = None,
                  logs_dir: Path | None = None) -> StudioServer:
    path = registry_path.resolve()
    registry = load_registry(path)
    server = StudioServer((host, port), Handler)
    server.debugger = DebuggerState(registry, str(path.parent), timeout)
    if review is not None:
        log, hero, evaluation = review[:3]
        raw = review[3] if len(review) > 3 else None
        server.review = ReviewState(log, hero, evaluation, raw, store_dir=logs_dir)
    else:
        server.review = ReviewState(store_dir=logs_dir)
    server.play = PlayState(registry, str(path.parent), timeout, store_dir=server.review.store_dir)
    dist = WEB_DIR / "dist"
    server.web_dir = (dist if (dist / "index.html").is_file() else WEB_DIR).resolve()
    return server
