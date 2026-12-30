"""Load the shared bot registry."""
from __future__ import annotations

import json
from pathlib import Path


def load_registry(path: Path) -> list[dict]:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise ValueError(f"cannot read bot registry {path}: {exc}") from exc
    if not isinstance(data, list):
        raise ValueError("bot registry must be a list")
    seen: set[str] = set()
    for entry in data:
        if not isinstance(entry, dict) or not isinstance(entry.get("name"), str):
            raise ValueError("every bot entry needs a string name")
        if entry["name"] in seen:
            raise ValueError(f"duplicate bot name: {entry['name']}")
        seen.add(entry["name"])
        command = entry.get("command")
        if not isinstance(command, list) or not command or not all(isinstance(x, str) for x in command):
            raise ValueError(f"bot {entry['name']} needs a command list")
    return data


def select_bots(registry: list[dict], names: list[str] | None) -> list[dict]:
    if not names:
        return [entry for entry in registry if entry.get("tournament", True)]
    by_name = {entry["name"]: entry for entry in registry}
    missing = [name for name in names if name not in by_name]
    if missing:
        raise ValueError(f"unknown bots: {', '.join(missing)}")
    return [by_name[name] for name in names]
