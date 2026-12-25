"""Adapter for lazyfish-lc/hanamikoji-pair AssemblyScript T3 bot.

Upstream: lazyfish-lc/hanamikoji-pair@185eeab4 (no license file found;
built locally by bots/setup_buaa_family.sh).
"""
from __future__ import annotations

from pathlib import Path

from bots.t3_bridge import serve_t3

HERE = Path(__file__).resolve().parent
BRIDGE = HERE / "vendor" / "lazyfish" / "src" / "T3" / "t3-as" / "build" / "release.js"


if __name__ == "__main__":
    raise SystemExit(serve_t3("lazyfish_buaa", "1.0", BRIDGE))
