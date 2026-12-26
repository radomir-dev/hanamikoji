"""Index raw BGA packets into table events and private player queues."""
from __future__ import annotations

from collections import defaultdict, deque

PRIVATE_TYPES = {"newCard", "privateSecret", "privateDiscard"}


class BgaLogError(Exception):
    pass


def card_types(cards: object) -> list[int]:
    if not cards:
        return []
    if isinstance(cards, dict):
        cards = list(cards.values())
    return [int(card["type"]) for card in cards]


def _mid(packet: dict) -> int:
    try:
        return int(packet.get("move_id"))
    except (TypeError, ValueError) as exc:
        raise BgaLogError(f"bad move_id: {packet.get('move_id')!r}") from exc


def index_packets(payload: dict) -> tuple[list[dict], list[dict], dict, dict]:
    data = payload.get("data")
    if not isinstance(data, dict) or not isinstance(data.get("logs"), list):
        raise BgaLogError("not a BGA log: missing data.logs")
    players = [
        {"id": str(player["id"]), "name": str(player.get("name", player["id"]))}
        for player in data.get("players", [])
    ]
    if len(players) != 2:
        raise BgaLogError("BGA log must contain exactly two players")
    table: list[dict] = []
    private: dict[tuple[int, str, str], deque] = defaultdict(deque)
    new_hands: dict[tuple[int, str], list[int]] = {}
    packets = sorted(enumerate(data["logs"]), key=lambda pair: (_mid(pair[1]), pair[0]))
    for _, packet in packets:
        mid = _mid(packet)
        channel = str(packet.get("channel", ""))
        for item in packet.get("data", []):
            kind = item.get("type")
            args = item.get("args") or {}
            if channel.startswith("/table/"):
                table.append({
                    "move_id": mid,
                    "time": packet.get("time"),
                    "type": kind,
                    "args": args,
                    "log": item.get("log", ""),
                })
            elif channel.startswith("/player/p"):
                pid = channel.rsplit("/p", 1)[1]
                if kind == "newHand":
                    new_hands[(mid, pid)] = card_types(args.get("cards"))
                elif kind in PRIVATE_TYPES:
                    private[(mid, pid, kind)].append(args)
    return players, table, private, new_hands


def pop_private(private: dict, kind: str, mid: int, pid: str) -> list[int]:
    queue = private.get((mid, pid, kind))
    if not queue:
        raise BgaLogError(f"missing {kind} for player {pid} in move {mid}")
    return card_types(queue.popleft().get("cards"))
