"""Local HTTP server for the bot debugger."""
from __future__ import annotations

import argparse
import json
import mimetypes
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

from hanamikoji.debug_game import validate_bot_hand
from hanamikoji.registry import load_registry
from hanamikoji.validation import IllegalMove

from .session import CommandError, DebugSession

WEB_DIR = Path(__file__).resolve().parent / "web"
MAX_BODY_BYTES = 1 << 20

class AppState:
    def __init__(self, registry: list[dict], cwd: str, timeout: float):
        self.registry = registry
        self.cwd = cwd
        self.timeout = timeout
        self.session: DebugSession | None = None
        self.lock = threading.Lock()
    def bots(self) -> list[dict]:
        fields = ("name", "language", "source", "timeout")
        return [{key: entry.get(key, "" if key != "timeout" else None) for key in fields} for entry in self.registry]
    def spec(self, name: object) -> dict:
        for entry in self.registry:
            if entry["name"] == name:
                return entry
        raise CommandError(f"unknown bot: {name!r}")
    def start_session(self, data: dict) -> dict:
        spec = self.spec(data.get("bot"))
        first_player = data.get("first_player", 0)
        if first_player not in (0, 1):
            raise CommandError("first_player must be 0 (human) or 1 (bot)")
        hand = data.get("hand")
        validate_bot_hand(hand)
        with self.lock:
            if self.session is not None:
                self.session.close()
            self.session = DebugSession(spec, self.cwd, hand, first_player, self.timeout)
            return self.session.snapshot()
    def require_session(self) -> DebugSession:
        if self.session is None:
            raise CommandError("no active session")
        return self.session
    def command(self, name: str, data: dict) -> dict:
        with self.lock:
            session = self.require_session()
            if name == "undo":
                self.session = session.undo()
                return self.session.snapshot()
            if name == "hand":
                session.submit_bot_hand(data.get("cards"))
            elif name == "draw":
                session.choose_draw(data.get("card"))
            elif name == "calculate":
                session.calculate_bot_action()
            elif name == "action":
                session.submit_action(data.get("action"))
            elif name == "choice":
                session.submit_choice(data.get("choice"))
            elif name == "reveal":
                session.submit_reveal(data.get("card"))
            else:
                raise CommandError(f"unknown command: {name}")
            return session.snapshot()
    def close_session(self) -> None:
        with self.lock:
            if self.session is not None:
                self.session.close()
                self.session = None
    def snapshot(self) -> dict | None:
        with self.lock:
            return None if self.session is None else self.session.snapshot()

class DebugServer(ThreadingHTTPServer):
    daemon_threads = True
    state: AppState
    web_dir: Path

class Handler(BaseHTTPRequestHandler):
    server: DebugServer
    def log_message(self, format: str, *args) -> None:
        pass
    def _send(self, status: int, body: bytes, content_type: str) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)
    def _json(self, status: int, payload: dict) -> None:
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
    def do_GET(self) -> None:
        route = urlparse(self.path).path
        if route == "/api/bots":
            self._json(200, {"bots": self.server.state.bots()})
        elif route == "/api/session":
            self._json(200, {"session": self.server.state.snapshot()})
        elif route.startswith("/api/"):
            self._error(404, "not found")
        else:
            self._static(route)
    def do_POST(self) -> None:
        route = urlparse(self.path).path
        try:
            data = self._body()
            if route == "/api/session":
                self._json(200, {"session": self.server.state.start_session(data)})
            elif route.startswith("/api/session/"):
                name = route.removeprefix("/api/session/")
                self._json(200, {"session": self.server.state.command(name, data)})
            else:
                self._error(404, "not found")
        except (CommandError, IllegalMove) as exc:
            self._error(400, str(exc))
    def do_DELETE(self) -> None:
        if urlparse(self.path).path == "/api/session":
            self.server.state.close_session()
            self._json(200, {"session": None})
        else:
            self._error(404, "not found")
    def _static(self, route: str) -> None:
        relative = "index.html" if route == "/" else route.lstrip("/")
        path = (self.server.web_dir / relative).resolve()
        if self.server.web_dir not in path.parents or not path.is_file():
            self._error(404, "not found")
            return
        content_type = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        if content_type.startswith("text/") or content_type == "application/javascript":
            content_type += "; charset=utf-8"
        self._send(200, path.read_bytes(), content_type)

def create_server(registry_path: Path, timeout: float = 2.0, host: str = "127.0.0.1", port: int = 8765) -> DebugServer:
    path = registry_path.resolve()
    registry = load_registry(path)
    server = DebugServer((host, port), Handler)
    server.state = AppState(registry, str(path.parent), timeout)
    server.web_dir = WEB_DIR.resolve()
    return server

def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Run the local Hanamikoji bot debugger")
    parser.add_argument("--config", default="bots.json")
    parser.add_argument("--timeout", type=float, default=2.0, help="seconds per bot request")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args(argv)
    try:
        server = create_server(Path(args.config), args.timeout, "127.0.0.1", args.port)
    except (OSError, ValueError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2
    host, port = server.server_address[:2]
    print(f"Hanamikoji debugger: http://{host}:{port}/", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.state.close_session()
        server.server_close()
    return 0
