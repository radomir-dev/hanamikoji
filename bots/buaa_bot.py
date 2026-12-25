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

LETTERS = "ABCDEFG"
DIGITS = {"secret": "1", "trade_off": "2", "gift": "3", "competition": "4"}
HERE = Path(__file__).resolve().parent
WORKER = HERE / "buaa_worker.mjs"
BRIDGE = HERE / "vendor" / "buaa" / "src" / "T3" / "t3-go" / "bridge.js"


def _letters(cards: list) -> str:
    return "".join(LETTERS[card] for card in cards)


def view_to_input(state: dict) -> tuple[str, str, list[int]]:
    player = state["player"]
    cards = _letters(state["hand"])
    board = [
        1 if owner == player else -1 if owner == 1 - player else 0
        for owner in state["geisha_owner"]
    ]
    tokens = []
    for entry in state["round_history"]:
        action = entry["action"]
        if action in ("secret", "trade_off"):
            hidden = [c for c in entry["cards"] if c is None]
            body = "X" * len(entry["cards"]) if hidden else _letters(entry["cards"])
            tokens.append(DIGITS[action] + body)
        elif action == "gift":
            body = _letters(entry["cards"])
            if entry.get("choice") is not None:
                body += "-" + LETTERS[entry["cards"][entry["choice"]]]
            tokens.append("3" + body)
        else:
            groups = entry["groups"]
            body = _letters(groups[0]) + _letters(groups[1])
            if entry.get("choice") is not None:
                body += "-" + _letters(groups[entry["choice"]])
            tokens.append("4" + body)
    return " ".join(tokens), cards, board


def _card(letter: str) -> int:
    if letter not in LETTERS:
        raise ValueError(f"invalid card letter: {letter!r}")
    return LETTERS.index(letter)


def parse_reply(reply: str, offer: dict | None) -> dict | int:
    if not isinstance(reply, str):
        raise ValueError(f"bridge reply must be a string, got {reply!r}")
    text = reply.strip()
    if offer is not None:
        return _parse_choice(text, offer)
    if len(text) < 2 or text[0] not in "1234":
        raise ValueError(f"bad action reply: {reply!r}")
    body = text[1:]
    if text[0] == "1":
        if len(body) != 1:
            raise ValueError(f"bad secret reply: {reply!r}")
        return {"action": "secret", "card": _card(body)}
    if text[0] == "2":
        if len(body) != 2:
            raise ValueError(f"bad trade_off reply: {reply!r}")
        return {"action": "trade_off", "cards": [_card(c) for c in body]}
    if text[0] == "3":
        if len(body) != 3:
            raise ValueError(f"bad gift reply: {reply!r}")
        return {"action": "gift", "cards": [_card(c) for c in body]}
    if len(body) != 4:
        raise ValueError(f"bad competition reply: {reply!r}")
    cards = [_card(c) for c in body]
    return {"action": "competition", "groups": [cards[:2], cards[2:]]}


def _parse_choice(text: str, offer: dict) -> int:
    if not text.startswith("-"):
        raise ValueError(f"bad offer response: {text!r}")
    cards = [_card(c) for c in text[1:]]
    if offer["kind"] == "gift":
        if len(cards) != 1:
            raise ValueError(f"gift response needs one card: {text!r}")
        for index, card in enumerate(offer["cards"]):
            if card == cards[0]:
                return index
        raise ValueError(f"gift response not in offer: {text!r}")
    if len(cards) != 2:
        raise ValueError(f"competition response needs two cards: {text!r}")
    for index, group in enumerate(offer["groups"]):
        if sorted(group) == sorted(cards):
            return index
    raise ValueError(f"competition response not in offer: {text!r}")


class Bridge:
    def __init__(self) -> None:
        if not BRIDGE.exists():
            raise RuntimeError(f"missing {BRIDGE}; run bots/setup_buaa.sh")
        self.proc = subprocess.Popen(
            ["node", str(WORKER), str(BRIDGE)],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            text=True,
            bufsize=1,
        )
        line = self.proc.stdout.readline()
        if not line:
            raise RuntimeError("BUAA worker failed to start")
        if not json.loads(line).get("ready"):
            raise RuntimeError("BUAA worker did not report ready")

    def call(self, history: str, cards: str, board: list[int]) -> str:
        request = {"history": history, "cards": cards, "board": board}
        self.proc.stdin.write(json.dumps(request) + "\n")
        self.proc.stdin.flush()
        line = self.proc.stdout.readline()
        if not line:
            raise RuntimeError("BUAA worker exited")
        response = json.loads(line)
        if not response.get("ok"):
            raise RuntimeError(response.get("error", "BUAA worker error"))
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
