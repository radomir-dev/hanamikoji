"""Adapter for the prebuilt classmate T3 bot in Cl0udTide/BUAA-SE-Hanamikoji.

Upstream: Cl0udTide/BUAA-SE-Hanamikoji@77820423 (no license file found;
prebuilt release.js/release.wasm at src/T3/classmate, copied by bots/setup_buaa_family.sh).
"""
from __future__ import annotations

from pathlib import Path

from bots.t3_bridge import serve_t3

HERE = Path(__file__).resolve().parent
BRIDGE = HERE / "vendor" / "cl0udtide" / "src" / "T3" / "classmate" / "release.js"


if __name__ == "__main__":
    raise SystemExit(serve_t3("buaa_classmate", "1.0", BRIDGE))
