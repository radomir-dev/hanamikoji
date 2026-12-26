"""Debugger session state for the unified app."""
from __future__ import annotations

import threading

from debugger.session import CommandError, DebugSession
from hanamikoji.codec import CodecError, decode_json
from hanamikoji.debug_game import validate_bot_hand


class DebuggerState:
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

    def restore_session(self, token: object) -> dict:
        if not isinstance(token, str) or not token:
            raise CommandError("state token is required")
        try:
            state = decode_json(token)
        except CodecError as exc:
            raise CommandError(str(exc)) from exc
        if not isinstance(state, dict) or not isinstance(state.get("bot"), str):
            raise CommandError("invalid session state")
        spec = self.spec(state["bot"])
        with self.lock:
            session = DebugSession.from_state(spec, self.cwd, self.timeout, state)
            if self.session is not None:
                self.session.close()
            self.session = session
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
            elif name == "confirm":
                session.confirm_bot_decision()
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
