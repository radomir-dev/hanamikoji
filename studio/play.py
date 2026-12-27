"""Play-game state for the unified app."""
from __future__ import annotations

import threading

from play.session import PlayError, PlaySession


class PlayState:
    def __init__(self, registry: list[dict], cwd: str, timeout: float, store_dir=None):
        self.registry = registry
        self.cwd = cwd
        self.timeout = timeout
        self.store_dir = store_dir
        self.session: PlaySession | None = None
        self.lock = threading.Lock()

    def spec(self, name: object) -> dict:
        for entry in self.registry:
            if entry["name"] == name:
                return entry
        raise PlayError(f"unknown bot: {name!r}")

    def start(self, data: dict) -> dict:
        spec = self.spec(data.get("bot"))
        opponent = data.get("opponent")
        opponent_spec = self.spec(opponent) if opponent is not None else None
        first_player = data.get("first_player", 0)
        seed = data.get("seed")
        if seed is not None and (isinstance(seed, bool) or not isinstance(seed, int)):
            raise PlayError("seed must be an integer")
        with self.lock:
            if self.session is not None:
                self.session.close()
            self.session = PlaySession(
                spec,
                self.cwd,
                first_player=first_player,
                timeout=self.timeout,
                seed=seed,
                store_dir=self.store_dir,
                opponent_spec=opponent_spec,
            )
            return self.session.snapshot()

    def require_session(self) -> PlaySession:
        if self.session is None:
            raise PlayError("no active game")
        return self.session

    def action(self, data: dict) -> dict:
        with self.lock:
            return self.require_session().submit_action(data.get("action"))

    def choice(self, data: dict) -> dict:
        with self.lock:
            return self.require_session().submit_choice(data.get("choice"))

    def step(self) -> dict:
        with self.lock:
            return self.require_session().step()

    def next_round(self) -> dict:
        with self.lock:
            return self.require_session().next_round()

    def snapshot(self) -> dict | None:
        with self.lock:
            return None if self.session is None else self.session.snapshot()

    def log_payload(self) -> dict | None:
        with self.lock:
            return None if self.session is None else self.session.log_payload()

    def close_session(self) -> None:
        with self.lock:
            if self.session is not None:
                self.session.close()
                self.session = None
