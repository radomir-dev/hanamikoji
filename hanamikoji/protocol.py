"""Subprocess transport for bots speaking JSON Lines over stdin/stdout."""
from __future__ import annotations

import json
import os
import selectors
import subprocess
import tempfile
import time

PROTOCOL_VERSION = 1
MAX_LINE_BYTES = 1 << 20
MIN_STARTUP_TIMEOUT = 15.0


class BotError(Exception):
    pass


class BotTimeout(BotError):
    pass


class BotProcess:
    def __init__(self, name: str, command: list[str], cwd: str, timeout: float):
        self.name = name
        self.command = command
        self.timeout = timeout
        self.version = ""
        self._next_id = 1
        self._buffer = b""
        self._stderr = tempfile.TemporaryFile()
        try:
            self.proc = subprocess.Popen(
                command,
                cwd=cwd,
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=self._stderr,
                bufsize=0,
            )
        except OSError as exc:
            self._stderr.close()
            raise BotError(f"cannot start bot: {exc}") from exc
        self._selector = selectors.DefaultSelector()
        self._selector.register(self.proc.stdout, selectors.EVENT_READ)

    def start(self) -> None:
        self.send(
            {
                "type": "hello",
                "protocol": PROTOCOL_VERSION,
                "time_limit_ms": int(self.timeout * 1000),
            }
        )
        reply = self._read_json(max(self.timeout, MIN_STARTUP_TIMEOUT))
        if not isinstance(reply, dict):
            raise BotError("handshake reply must be an object")
        if "name" in reply:
            self.name = str(reply["name"])
        self.version = str(reply.get("version", ""))

    def request(self, kind: str, payload: dict, expected_type: str) -> dict:
        request_id = self._next_id
        self._next_id += 1
        message = {"type": kind, "id": request_id, **payload}
        self.send(message)
        reply = self._read_json(self.timeout)
        if not isinstance(reply, dict) or reply.get("id") != request_id:
            raise BotError(f"reply does not match request {request_id}")
        if reply.get("type") != expected_type:
            raise BotError(f"expected reply type {expected_type!r}, got {reply.get('type')!r}")
        return reply

    def send(self, message: dict) -> None:
        data = (json.dumps(message, separators=(",", ":")) + "\n").encode("utf-8")
        try:
            self.proc.stdin.write(data)
            self.proc.stdin.flush()
        except (BrokenPipeError, OSError) as exc:
            raise BotError(f"{self.name} closed stdin: {exc}") from exc

    def _read_json(self, timeout: float) -> object:
        line = self._read_line(timeout)
        try:
            return json.loads(line)
        except json.JSONDecodeError as exc:
            raise BotError(f"invalid JSON from {self.name}: {line[:200]!r}") from exc

    def _read_line(self, timeout: float) -> str:
        deadline = time.monotonic() + timeout
        while b"\n" not in self._buffer:
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                raise BotTimeout(f"{self.name} timed out after {timeout:.2f}s")
            if not self._selector.select(remaining):
                raise BotTimeout(f"{self.name} timed out after {timeout:.2f}s")
            chunk = os.read(self.proc.stdout.fileno(), 65536)
            if not chunk:
                raise BotError(self._with_stderr(f"{self.name} closed stdout"))
            self._buffer += chunk
            if len(self._buffer) > MAX_LINE_BYTES:
                raise BotError(f"{self.name} sent an oversized line")
        line, self._buffer = self._buffer.split(b"\n", 1)
        return line.decode("utf-8", errors="replace").strip()

    def _with_stderr(self, message: str) -> str:
        tail = self.stderr_tail()
        return f"{message}; stderr: {tail}" if tail else message

    def stderr_tail(self, limit: int = 400) -> str:
        try:
            self._stderr.seek(0)
            data = self._stderr.read()
            return data[-limit:].decode("utf-8", errors="replace").strip()
        except (OSError, ValueError):
            return ""

    def finish(self, payload: dict) -> None:
        try:
            self.send({"type": "game_over", **payload})
        except BotError:
            pass
        self.close()

    def close(self) -> None:
        try:
            self._selector.close()
        except Exception:
            pass
        try:
            self.proc.stdin.close()
        except OSError:
            pass
        if self.proc.poll() is None:
            try:
                self.proc.wait(timeout=0.5)
            except subprocess.TimeoutExpired:
                self.proc.kill()
                self.proc.wait()
        try:
            self.proc.stdout.close()
        except OSError:
            pass
        self._stderr.close()
