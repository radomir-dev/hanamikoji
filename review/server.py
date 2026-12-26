"""Review payload constants used by the unified studio server."""
from __future__ import annotations

CARDS = [
    {"value": 2, "color": "fioletowa", "item": "Flet"},
    {"value": 2, "color": "czerwona", "item": "Wachlarz"},
    {"value": 2, "color": "żółta", "item": "Zwój"},
    {"value": 3, "color": "pomarańczowa", "item": "Shamisen"},
    {"value": 3, "color": "niebieska", "item": "Parasol"},
    {"value": 4, "color": "zielona", "item": "Herbata"},
    {"value": 5, "color": "różowa", "item": "Kwiaty"},
]
ACTIONS = [
    {"key": "secret", "label": "Sekret", "cards": 1},
    {"key": "trade_off", "label": "Eliminacja", "cards": 2},
    {"key": "gift", "label": "Kompromis", "cards": 3},
    {"key": "competition", "label": "Podwójny Podarunek", "cards": 4},
]


def payload_for(log: dict, hero: str, evaluation: dict | None = None) -> dict:
    return {
        "players": log["players"],
        "hero": hero,
        "cards": CARDS,
        "actions": ACTIONS,
        "rounds": log["rounds"],
        "steps": log["steps"],
        "final": log["final"],
        "evaluation": evaluation,
    }
