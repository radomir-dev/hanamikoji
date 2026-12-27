"""Build a full Game state consistent with a player's protocol view."""
from __future__ import annotations

import copy
import random

from .rules import Game


def _hidden_slots(view: dict, hero: int) -> tuple[int, int, int, int, int]:
    opp = 1 - hero
    opp_used = view["actions_used"][opp]
    opp_secret = 1 if "secret" in opp_used else 0
    opp_discards = 2 if "trade_off" in opp_used else 0
    removed = 1
    deck = int(view["draw_pile_remaining"])
    unseen_total = sum(view["unseen_counts"])
    opp_hand = unseen_total - opp_secret - opp_discards - removed - deck
    if opp_hand < 0:
        raise ValueError(f"inconsistent hidden slots: {unseen_total} unseen cards")
    return opp_hand, opp_secret, opp_discards, removed, deck


def _pending_from_offer(offer: dict | None, hero: int) -> dict | None:
    if offer is None:
        return None
    active = 1 - hero
    if offer["kind"] == "gift":
        return {"kind": "gift", "cards": list(offer["cards"]), "active": active}
    return {
        "kind": "competition",
        "groups": [list(group) for group in offer["groups"]],
        "active": active,
    }


def sample_game(view: dict, offer: dict | None, rng: random.Random) -> Game:
    hero = int(view["player"])
    opp = 1 - hero
    opp_hand, opp_secret, opp_discards, removed, deck = _hidden_slots(view, hero)
    pool = [card for card, count in enumerate(view["unseen_counts"]) for _ in range(count)]
    if len(pool) != opp_hand + opp_secret + opp_discards + removed + deck:
        raise ValueError("unseen pool does not match hidden slots")
    rng.shuffle(pool)
    index = 0
    hand_opp = sorted(pool[index:index + opp_hand])
    index += opp_hand
    secret_opp = pool[index] if opp_secret else None
    index += opp_secret
    discard_opp = sorted(pool[index:index + opp_discards])
    index += opp_discards
    removed_card = pool[index]
    index += removed
    draw_pile = pool[index:]

    pending = _pending_from_offer(offer, hero)
    waiting = ("choice", hero) if pending is not None else ("action", int(view["active_player"]))
    game = Game.__new__(Game)
    game.seed = rng.getrandbits(63)
    game.max_rounds = 100
    game.rng = random.Random(rng.getrandbits(63))
    game.round = int(view["round"]) - 1
    game.first_player = int(view["first_player"])
    game.marks = list(view["geisha_owner"])
    game.turns_taken = int(view["turns_taken"])
    game.pending = pending
    game.waiting = waiting
    game._drawn = view["drawn_card"] if waiting[0] == "action" else None
    hands: list[list[int]] = [[], []]
    hands[hero] = sorted(view["hand"])
    hands[opp] = hand_opp
    game.hands = hands
    game.draw_pile = draw_pile
    game.removed = removed_card
    game.public = [list(view["public"][0]), list(view["public"][1])]
    secrets: list[int | None] = [None, None]
    secrets[hero] = view["secret"]
    secrets[opp] = secret_opp
    game.secrets = secrets
    discards: list[list[int]] = [[], []]
    discards[hero] = sorted(view["discards"])
    discards[opp] = discard_opp
    game.discards = discards
    game.used = [set(view["actions_used"][0]), set(view["actions_used"][1])]
    game.history = [{**entry} for entry in view["round_history"]]
    game.winner = None
    return game


def clone_game(game: Game) -> Game:
    clone = Game.__new__(Game)
    clone.seed = game.seed
    clone.max_rounds = game.max_rounds
    clone.rng = copy.copy(game.rng)
    clone.round = game.round
    clone.first_player = game.first_player
    clone.marks = list(game.marks)
    clone.turns_taken = game.turns_taken
    clone.pending = copy.deepcopy(game.pending)
    clone.waiting = game.waiting
    clone._drawn = game._drawn
    clone.hands = [list(game.hands[0]), list(game.hands[1])]
    clone.draw_pile = list(game.draw_pile)
    clone.removed = game.removed
    clone.public = [list(game.public[0]), list(game.public[1])]
    clone.secrets = list(game.secrets)
    clone.discards = [list(game.discards[0]), list(game.discards[1])]
    clone.used = [set(game.used[0]), set(game.used[1])]
    clone.history = [dict(entry) for entry in game.history]
    clone.winner = game.winner
    return clone
