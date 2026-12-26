"""Reviewer state for the unified app."""
from __future__ import annotations

import json
import threading
from pathlib import Path

from hanamikoji.codec import CodecError, decode_json, encode_json
from review import load_log, resolve_player
from review.bga_index import BgaLogError
from review.events import extract_game
from review.replay import build_log
from review.server import payload_for
from review.store import STORE_DIR, list_logs, load_log_raw, save_log


def load_review_file(log_path: Path, player: str | None = None,
                     eval_path: Path | None = None) -> tuple[dict, str, dict | None, dict]:
    raw = json.loads(log_path.read_text(encoding="utf-8"))
    log = load_log(log_path)
    hero = resolve_player(log, player)
    if eval_path is None:
        sidecar = log_path.with_name(log_path.name + ".eval.json")
        eval_path = sidecar if sidecar.is_file() else None
    evaluation = json.loads(eval_path.read_text(encoding="utf-8")) if eval_path else None
    return log, hero, evaluation, raw


class ReviewState:
    def __init__(self, log: dict | None = None, hero: str | None = None,
                 evaluation: dict | None = None, raw: dict | None = None,
                 store_dir: Path | None = None):
        self.lock = threading.Lock()
        self.store_dir = STORE_DIR if store_dir is None else store_dir
        self.payload = payload_for(log, hero, evaluation) if log is not None else None
        if self.payload is not None and raw is not None:
            self.payload["source"] = encode_json(raw)

    def current(self) -> dict | None:
        with self.lock:
            return self.payload

    def _build(self, raw: object, player: str | None, save: bool = False) -> dict:
        try:
            if isinstance(raw, str):
                raw = json.loads(raw)
            if not isinstance(raw, dict):
                raise BgaLogError("log must be a JSON object")
            log = build_log(extract_game(raw))
            hero = resolve_player(log, player)
            payload = payload_for(log, hero, None)
            payload["source"] = encode_json(raw)
        except json.JSONDecodeError as exc:
            raise BgaLogError(f"invalid JSON: {exc}") from exc
        except CodecError as exc:
            raise BgaLogError(str(exc)) from exc
        if save:
            payload["stored"] = save_log(raw, self.store_dir)
        with self.lock:
            self.payload = payload
        return payload

    def load_raw(self, raw: object, player: str | None = None) -> dict:
        return self._build(raw, player, save=True)

    def load_stored(self, ident: object, player: str | None = None) -> dict:
        raw = load_log_raw(ident, self.store_dir)
        return self._build(raw, player)

    def logs(self) -> list[dict]:
        return list_logs(self.store_dir)

    def load_token(self, token: object, player: str | None = None) -> dict:
        if not isinstance(token, str):
            raise BgaLogError("log token must be a string")
        try:
            raw = decode_json(token)
        except CodecError as exc:
            raise BgaLogError(f"invalid log token: {exc}") from exc
        return self._build(raw, player)
