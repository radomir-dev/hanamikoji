"""Compute stable ids for logs."""
from __future__ import annotations

import hashlib
import json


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
