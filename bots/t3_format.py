"""Conversion between our player view and the BUAA/T3 history-cards-board format."""
from __future__ import annotations

LETTERS = "ABCDEFG"
DIGITS = {"secret": "1", "trade_off": "2", "gift": "3", "competition": "4"}


def _letters(cards: list[int]) -> str:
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
