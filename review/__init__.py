"""Read-only review of raw BGA Hanamikoji logs."""
from __future__ import annotations

import json
from pathlib import Path

from .events import BgaLogError, extract_game
from .replay import build_log


def load_log(path: str | Path) -> dict:
    payload = json.loads(Path(path).read_text(encoding="utf-8"))
    return build_log(extract_game(payload))
