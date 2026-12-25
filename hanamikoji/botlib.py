"""Helpers for writing tournament bots that speak JSON Lines over stdio."""
from __future__ import annotations

import json
import sys
from typing import Callable


def send(message: dict) -> None:
    sys.stdout.write(json.dumps(message, separators=(",", ":")) + "\n")
    sys.stdout.flush()


def read_message() -> dict | None:
    line = sys.stdin.readline()
    if not line:
        return None
    return json.loads(line)


def serve(
    name: str,
    version: str,
    on_action: Callable[[dict], dict],
    on_offer: Callable[[dict, dict], int],
) -> None:
    hello = read_message()
    if hello is None or hello.get("type") != "hello":
        return
    send({"name": name, "version": version})
    while True:
        message = read_message()
        if message is None:
            return
        kind = message.get("type")
        if kind == "game_over":
            return
        request_id = message.get("id")
        if kind == "choose_action":
            reply = on_action(message["state"])
            send({"type": "action", "id": request_id, "action": reply})
        elif kind == "respond_offer":
            choice = on_offer(message["state"], message["offer"])
            send({"type": "choice", "id": request_id, "choice": choice})
        else:
            return
