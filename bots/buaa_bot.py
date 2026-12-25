"""Adapter for the BUAA-2026 Go Monte Carlo bot.

Upstream: Rosalind-savona/BUAA-2026-SE-PairProgramming-public@66c0b245
(no license file found; built locally into bots/vendor by bots/setup_buaa.sh).
"""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from hanamikoji.botlib import serve

from bots.t3_format import parse_reply, view_to_input

HERE = Path(__file__).resolve().parent
WORKER = HERE / "t3_worker.mjs"
BRIDGE = HERE / "vendor" / "buaa" / "src" / "T3" / "t3-go" / "bridge.js"


class Bridge:
    def __init__(self, bridge_path: Path = BRIDGE) -> None:
        if not bridge_path.exists():
            raise RuntimeError(f"missing {bridge_path}; run bots/setup_buaa.sh")
        self.proc = subprocess.Popen(
            ["node", str(WORKER), str(bridge_path)],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            text=True,
            bufsize=1,
        )
        line = self.proc.stdout.readline()
        if not line:
            raise RuntimeError("T3 worker failed to start")
        if not json.loads(line).get("ready"):
            raise RuntimeError("T3 worker did not report ready")

    def call(self, history: str, cards: str, board: list[int]) -> str:
        request = {"history": history, "cards": cards, "board": board}
        self.proc.stdin.write(json.dumps(request) + "\n")
        self.proc.stdin.flush()
        line = self.proc.stdout.readline()
        if not line:
            raise RuntimeError("T3 worker exited")
        response = json.loads(line)
        if not response.get("ok"):
            raise RuntimeError(response.get("error", "T3 worker error"))
        return response["reply"]

    def close(self) -> None:
        if self.proc.poll() is None:
            self.proc.terminate()
            try:
                self.proc.wait(timeout=1)
            except subprocess.TimeoutExpired:
                self.proc.kill()
                self.proc.wait()
        for stream in (self.proc.stdin, self.proc.stdout):
            try:
                stream.close()
            except OSError:
                pass


def main() -> int:
    bridge: Bridge | None = None
    try:
        bridge = Bridge()

        def on_action(state: dict) -> dict:
            history, cards, board = view_to_input(state)
            return parse_reply(bridge.call(history, cards, board), None)

        def on_offer(state: dict, offer: dict) -> int:
            history, cards, board = view_to_input(state)
            return parse_reply(bridge.call(history, cards, board), offer)

        serve("buaa_montecarlo", "1.0", on_action, on_offer)
        return 0
    except Exception as exc:
        print(f"buaa adapter error: {exc}", file=sys.stderr)
        return 1
    finally:
        if bridge is not None:
            bridge.close()


if __name__ == "__main__":
    raise SystemExit(main())
