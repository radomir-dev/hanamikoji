"""Adapter for Cl0udTide/BUAA-SE-Hanamikoji AssemblyScript T3 bot.

Upstream: Cl0udTide/BUAA-SE-Hanamikoji@77820423 (no license file found;
built locally by bots/setup_buaa_family.sh).
"""
from __future__ import annotations

from pathlib import Path

from bots.t3_bridge import serve_t3

HERE = Path(__file__).resolve().parent
BRIDGE = HERE / "vendor" / "cl0udtide" / "src" / "T3" / "t3-as" / "build" / "release.js"


if __name__ == "__main__":
    raise SystemExit(serve_t3("cl0udtide_buaa", "1.0", BRIDGE))
