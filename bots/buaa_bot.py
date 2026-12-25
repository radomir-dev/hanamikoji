"""Adapter for the BUAA-2026 Go Monte Carlo bot.

Upstream: Rosalind-savona/BUAA-2026-SE-PairProgramming-public@66c0b245
(no license file found; built locally into bots/vendor by bots/setup_buaa.sh).
"""
from __future__ import annotations

from pathlib import Path

from bots.t3_bridge import serve_t3

HERE = Path(__file__).resolve().parent
BRIDGE = HERE / "vendor" / "buaa" / "src" / "T3" / "t3-go" / "bridge.js"


if __name__ == "__main__":
    raise SystemExit(serve_t3("buaa_montecarlo", "1.0", BRIDGE))
