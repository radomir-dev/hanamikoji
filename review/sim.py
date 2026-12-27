"""Sampled mid-round game states and random playouts for the evaluator."""
from __future__ import annotations

import copy
import random

from hanamikoji.moves import legal_actions, legal_choices, random_action
from hanamikoji.rules import Game

MAX_ROLLOUT_STEPS = 500


def _allocate_hidden(view: dict, hero_seat: int, rng: random.Random):
    opp = 1 - hero_seat
    unseen = view["unseen_counts"]
    opp_hand = view["hand_counts"][opp]
    opp_secret = 1 if view["opponent_hidden"]["secret"] else 0
    opp_discards = view["opponent_hidden"]["discards"]
    removed = 1
    deck = view["draw_pile_remaining"]
    slots = opp_hand + opp_secret + opp_discards + removed + deck
    if sum(unseen) != slots:
        raise ValueError(
            f"inconsistent hidden slots: {sum(unseen)} unseen cards, {slots} slots"
        )
    pool = [card for card, count in enumerate(unseen) for _ in range(count)]
    rng.shuffle(pool)
    index = 0
    hand = sorted(pool[index:index + opp_hand])
    index += opp_hand
    secret = pool[index] if opp_secret else None
    index += opp_secret
    discards = sorted(pool[index:index + opp_discards])
    index += opp_discards
    removed_card = pool[index]
    index += removed
    draw_pile = pool[index:]
    return hand, secret, discards, removed_card, draw_pile


def _pending_from_view(view: dict, player_ids: list[str]):
    pending = view.get("pending")
    if not pending:
        return None, None
    offerer = player_ids.index(pending["offerer"])
    chooser = 1 - offerer
    if pending["kind"] == "gift":
        state = {"kind": "gift", "cards": list(pending["cards"]), "active": offerer}
    else:
        state = {
            "kind": "competition",
            "groups": [list(group) for group in pending["groups"]],
            "active": offerer,
        }
    return state, ("choice", chooser)


def sample_game(view: dict, hero_seat: int, player_ids: list[str],
                rng: random.Random) -> Game:
    opp_hand, opp_secret, opp_discards, removed, draw_pile = _allocate_hidden(
        view, hero_seat, rng
    )
    pending, waiting = _pending_from_view(view, player_ids)
    if waiting is None:
        active = int(view["active_player"])
        waiting = ("action", active)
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
    hands = [[], []]
    hands[hero_seat] = sorted(view["hand"])
    hands[1 - hero_seat] = opp_hand
    game.hands = hands
    game.draw_pile = draw_pile
    game.removed = removed
    game.public = [list(view["public"][0]), list(view["public"][1])]
    secrets = [None, None]
    secrets[hero_seat] = view["secret"]
    secrets[1 - hero_seat] = opp_secret
    game.secrets = secrets
    discards = [[], []]
    discards[hero_seat] = sorted(view["discards"])
    discards[1 - hero_seat] = opp_discards
    game.discards = discards
    game.used = [set(view["actions_used"][0]), set(view["actions_used"][1])]
    game.history = []
    if pending is not None:
        if pending["kind"] == "gift":
            entry = {"seat": pending["active"], "action": "gift",
                     "cards": list(pending["cards"]), "choice": None}
        else:
            entry = {"seat": pending["active"], "action": "competition",
                     "groups": [list(group) for group in pending["groups"]], "choice": None}
        game.history.append(entry)
    game.winner = None
    return game


def finish_playout(current: Game, hero_seat: int, rng: random.Random) -> float:
    current.rng = rng
    for _ in range(MAX_ROLLOUT_STEPS):
        if current.winner is not None:
            break
        if current.pending is not None:
            chooser = current.waiting[1]
            choices = legal_choices(current, chooser)
            current.apply_choice(chooser, rng.choice(choices))
        else:
            if current.waiting is None or current.waiting[0] != "action":
                raise ValueError(f"unexpected waiting state: {current.waiting}")
            seat = current.waiting[1]
            current.apply_action(seat, random_action(current, seat, rng))
    if current.winner is None:
        return 0.5
    if current.winner == -1:
        return 0.5
    return 1.0 if current.winner == hero_seat else 0.0


def playout(game: Game, hero_seat: int, rng: random.Random) -> float:
    current = copy.deepcopy(game)
    return finish_playout(current, hero_seat, rng)
