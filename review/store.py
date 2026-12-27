"""Persist uploaded BGA logs in review/logs keyed by table id."""
from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path

from .bga_index import BgaLogError

STORE_DIR = Path(__file__).resolve().parent / "logs"
ID_PATTERN = re.compile(r"^[A-Za-z0-9-]+$")


def canonical_json(raw: dict) -> str:
    return json.dumps(raw, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def _table_id(raw: dict) -> str | None:
    data = raw.get("data")
    logs = data.get("logs") if isinstance(data, dict) else None
    if not isinstance(logs, list) or not logs:
        return None
    ids: set[str] = set()
    for packet in logs:
        if not isinstance(packet, dict):
            return None
        value = packet.get("table_id")
        if value is None or value == "":
            return None
        ids.add(str(value))
    return ids.pop() if len(ids) == 1 else None


def log_id(raw: dict) -> str:
    table = _table_id(raw)
    if table is not None:
        return f"table-{table}"
    digest = hashlib.sha256(canonical_json(raw).encode("utf-8")).hexdigest()
    if raw.get("format") == "hanamikoji-play":
        return f"play-{digest[:16]}"
    return f"hash-{digest}"


def save_log(raw: dict, store_dir: Path = STORE_DIR) -> dict:
    ident = log_id(raw)
    path = store_dir / f"{ident}.json"
    canonical = canonical_json(raw)
    duplicate = False
    if path.is_file():
        try:
            existing = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            existing = None
        if isinstance(existing, dict) and canonical_json(existing) == canonical:
            duplicate = True
    if not duplicate:
        try:
            store_dir.mkdir(parents=True, exist_ok=True)
            path.write_text(canonical + "\n", encoding="utf-8")
        except OSError as exc:
            raise BgaLogError(f"cannot save log: {exc}") from exc
    return {"id": ident, "duplicate": duplicate}


def load_log_raw(ident: object, store_dir: Path = STORE_DIR) -> dict:
    if not isinstance(ident, str) or not ID_PATTERN.match(ident):
        raise BgaLogError(f"unknown log: {ident!r}")
    path = store_dir / f"{ident}.json"
    try:
        raw = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise BgaLogError(f"unknown log: {ident}") from exc
    if not isinstance(raw, dict):
        raise BgaLogError(f"unknown log: {ident}")
    return raw


def _player_names(raw: dict) -> list[str]:
    if raw.get("format") == "hanamikoji-play":
        game_data = raw.get("game_data")
        players = game_data.get("players") if isinstance(game_data, dict) else None
        if not isinstance(players, list):
            return []
    else:
        data = raw.get("data")
        players = data.get("players") if isinstance(data, dict) else None
        if not isinstance(players, list):
            return []
    return [
        str(player.get("name", player.get("id", "")))
        for player in players
        if isinstance(player, dict)
    ]


def _list_key(entry: dict) -> tuple:
    ident = entry["id"]
    if ident.startswith("table-"):
        suffix = ident.removeprefix("table-")
        if suffix.isdigit():
            return (0, -int(suffix), ident)
    return (1, 0, ident)


def list_logs(store_dir: Path = STORE_DIR) -> list[dict]:
    if not store_dir.is_dir():
        return []
    entries = []
    for path in store_dir.glob("*.json"):
        try:
            raw = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        if not isinstance(raw, dict):
            continue
        entries.append({"id": path.stem, "table_id": _table_id(raw), "players": _player_names(raw)})
    return sorted(entries, key=_list_key)
