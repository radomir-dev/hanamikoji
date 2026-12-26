"""Prologin API shim for Triw-12 Algo_normal backed by our player view."""
from __future__ import annotations

from enum import IntEnum
from typing import NamedTuple

from bots.will_dqn_format import opponent_hand_size

USED_NAMES = ("secret", "trade_off", "gift", "competition")


class action(IntEnum):
    VALIDER = 0
    DEFAUSSER = 1
    CHOIX_TROIS = 2
    CHOIX_PAQUETS = 3
    PREMIER_JOUEUR = 4


class error(IntEnum):
    OK = 0
    ACTION_DEJA_JOUEE = 1
    CARTES_INVALIDES = 2
    PAQUET_INVALIDE = 3
    GEISHA_INVALIDES = 4
    JOUEUR_INVALIDE = 5
    CHOIX_INVALIDE = 6
    ACTION_INVALIDE = 7


class joueur(IntEnum):
    JOUEUR_1 = 0
    JOUEUR_2 = 1
    EGALITE = 2


class action_jouee(NamedTuple):
    act: action
    c1: int
    c2: int
    c3: int
    c4: int


_context: dict = {}


def _set_context(state: dict, offer: dict | None = None) -> None:
    _context.clear()
    _context.update({"state": state, "offer": offer, "chosen": None})


def _take_choice():
    return _context.get("chosen")


def id_joueur() -> joueur:
    return joueur(_context["state"]["player"])


def id_adversaire() -> joueur:
    return joueur(1 - _context["state"]["player"])


def manche() -> int:
    return _context["state"]["round"] - 1


def tour() -> int:
    return _context["state"]["turns_taken"]


def _last_action() -> action_jouee:
    offer = _context.get("offer")
    if offer is not None:
        if offer["kind"] == "gift":
            cards = offer["cards"]
            return action_jouee(action.CHOIX_TROIS, cards[0], cards[1], cards[2], -1)
        groups = offer["groups"]
        return action_jouee(
            action.CHOIX_PAQUETS, groups[0][0], groups[0][1], groups[1][0], groups[1][1]
        )
    history = _context["state"]["round_history"]
    if not history:
        return action_jouee(action.PREMIER_JOUEUR, -1, -1, -1, -1)
    last = history[-1]
    kind = action(USED_NAMES.index(last["action"]))
    if kind in (action.VALIDER, action.DEFAUSSER):
        cards = [card if card is not None else -1 for card in last["cards"]]
        values = cards + [-1] * (4 - len(cards))
        return action_jouee(kind, values[0], values[1], values[2], values[3])
    if kind == action.CHOIX_TROIS:
        cards = last["cards"]
        return action_jouee(kind, cards[0], cards[1], cards[2], -1)
    groups = last["groups"]
    return action_jouee(kind, groups[0][0], groups[0][1], groups[1][0], groups[1][1])


def tour_precedent() -> action_jouee:
    return _last_action()


def nb_cartes_validees(j: joueur, g: int) -> int:
    if not 0 <= g < 7:
        return -1
    return _context["state"]["public"][int(j)][g]


def possession_geisha(g: int) -> joueur:
    owner = _context["state"]["geisha_owner"][g]
    return joueur.EGALITE if owner == -1 else joueur(owner)


def est_jouee_action(j: joueur, a: action) -> bool:
    if a == action.PREMIER_JOUEUR:
        return False
    state = _context["state"]
    if USED_NAMES[int(a)] in state["actions_used"][int(j)]:
        return True
    chosen = _context.get("chosen")
    return (
        j == state["player"]
        and chosen is not None
        and isinstance(chosen, dict)
        and chosen.get("action") == USED_NAMES[int(a)]
    )


def nb_cartes(j: joueur) -> int:
    state = _context["state"]
    if int(j) == state["player"]:
        return len(state["hand"])
    return opponent_hand_size(state)


def cartes_en_main() -> list[int]:
    return list(_context["state"]["hand"])


def carte_piochee() -> int:
    drawn = _context["state"].get("drawn_card")
    return -1 if drawn is None else drawn


def _record(payload, kind: action) -> error:
    if _context.get("chosen") is not None:
        return error.ACTION_DEJA_JOUEE
    _context["chosen"] = payload
    _context["chosen_action"] = kind
    return error.OK


def action_valider(c: int) -> error:
    return _record({"action": "secret", "card": int(c)}, action.VALIDER)


def action_defausser(c1: int, c2: int) -> error:
    return _record({"action": "trade_off", "cards": [int(c1), int(c2)]}, action.DEFAUSSER)


def action_choix_trois(c1: int, c2: int, c3: int) -> error:
    return _record({"action": "gift", "cards": [int(c1), int(c2), int(c3)]}, action.CHOIX_TROIS)


def action_choix_paquets(c1: int, c2: int, c3: int, c4: int) -> error:
    return _record(
        {"action": "competition", "groups": [[int(c1), int(c2)], [int(c3), int(c4)]]},
        action.CHOIX_PAQUETS,
    )


def repondre_choix_trois(c: int) -> error:
    return _record(int(c), action.CHOIX_TROIS)


def repondre_choix_paquets(p: int) -> error:
    return _record(int(p), action.CHOIX_PAQUETS)
