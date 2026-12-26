"""Adapter for EastDetective/ProjectHanamikoji fuzzy-logic AiBrain (Java).

Upstream commit e98e66864ed77c1da259eb9b26837c058c72a613 (no license file found).
Built locally by bots/setup_east.sh; headless GiftHands stub and EastWorker CLI
live in bots/java/east/.
"""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

from hanamikoji.botlib import serve

HERE = Path(__file__).resolve().parent
BUILD = HERE / "vendor" / "east" / "build"
USED_ORDER = ("secret", "trade_off", "gift", "competition")


def _csv(values: list[int]) -> str:
    return ",".join(str(value) for value in values) if values else "-"


def state_context(state: dict) -> list[str]:
    player = state["player"]
    opponent = 1 - player
    used = "".join("1" if name in state["actions_used"][player] else "0" for name in USED_ORDER)
    opp_used = "".join("1" if name in state["actions_used"][opponent] else "0" for name in USED_ORDER)
    owners = "".join(
        "s" if owner == player else "p" if owner == opponent else "f"
        for owner in state["geisha_owner"]
    )
    secret = state["secret"] if state["secret"] is not None else -1
    return [
        _csv(state["hand"]),
        _csv(state["public"][player]),
        _csv(state["public"][opponent]),
        used,
        opp_used,
        owners,
        str(secret),
        _csv(state["discards"]),
    ]


def action_command(state: dict) -> str:
    return "A " + " ".join(state_context(state))


def offer_command(state: dict, offer: dict) -> str:
    context = " ".join(state_context(state))
    if offer["kind"] == "gift":
        return "G " + context + " " + _csv(offer["cards"])
    cards = list(offer["groups"][0]) + list(offer["groups"][1])
    return "C " + context + " " + _csv(cards)


def parse_action_reply(line: str) -> dict:
    parts = line.strip().split()
    if not parts or parts[0] != "OK":
        raise ValueError(f"bad east action reply: {line!r}")
    cards = [int(part) for part in parts[1:]]
    if len(cards) == 1:
        return {"action": "secret", "card": cards[0]}
    if len(cards) == 2:
        return {"action": "trade_off", "cards": cards}
    if len(cards) == 3:
        return {"action": "gift", "cards": cards}
    if len(cards) == 4:
        return {"action": "competition", "groups": [cards[:2], cards[2:]]}
    raise ValueError(f"bad east action length: {line!r}")


def parse_choice_reply(line: str) -> int:
    parts = line.strip().split()
    if len(parts) != 2 or parts[0] != "CHOICE":
        raise ValueError(f"bad east choice reply: {line!r}")
    return int(parts[1])


class JavaWorker:
    def __init__(self) -> None:
        if not (BUILD / "EastWorker.class").exists():
            raise RuntimeError(f"missing EastWorker classes in {BUILD}; run bots/setup_east.sh")
        self.proc = subprocess.Popen(
            ["java", "-cp", str(BUILD), "EastWorker"],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            text=True,
            bufsize=1,
        )

    def ask(self, line: str) -> str:
        self.proc.stdin.write(line + "\n")
        self.proc.stdin.flush()
        reply = self.proc.stdout.readline()
        if not reply:
            raise RuntimeError("East worker exited")
        reply = reply.strip()
        if reply.startswith("ERROR"):
            raise RuntimeError(reply)
        return reply

    def close(self) -> None:
        if self.proc.poll() is None:
            try:
                self.proc.stdin.write("QUIT\n")
                self.proc.stdin.flush()
            except OSError:
                pass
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
    worker: JavaWorker | None = None
    try:
        worker = JavaWorker()

        def on_action(state: dict) -> dict:
            return parse_action_reply(worker.ask(action_command(state)))

        def on_offer(state: dict, offer: dict) -> int:
            return parse_choice_reply(worker.ask(offer_command(state, offer)))

        serve("east_fuzzy", "1.0", on_action, on_offer)
        return 0
    except Exception as exc:
        print(f"east adapter error: {exc}", file=sys.stderr)
        return 1
    finally:
        if worker is not None:
            worker.close()


if __name__ == "__main__":
    raise SystemExit(main())
