"""Extract rounds, deals and semantic events from a raw BGA log."""
from __future__ import annotations

from hanamikoji.cards import FULL_DECK

from .bga_index import BgaLogError, card_types, index_packets, pop_private


def _action(event: dict, actor: str, action: dict) -> dict:
    return {
        "kind": "action", "actor": actor, "action": action, "move_id": event["move_id"],
        "time": event["time"],
    }


def _offer(event: dict) -> tuple[dict, dict]:
    args = event["args"]
    actor = str(args["player_id"])
    number = int(args.get("action_number", 0))
    if number == 3:
        cards = card_types(args.get("waiting_1_cards"))
        if len(cards) != 3:
            raise BgaLogError(f"gift in move {event['move_id']} has {len(cards)} cards")
        action = {"action": "gift", "cards": cards}
        pending = {"kind": "gift", "cards": cards, "offerer": actor}
    elif number == 4:
        groups = [
            card_types(args.get("waiting_1_cards")),
            card_types(args.get("waiting_2_cards")),
        ]
        if any(len(group) != 2 for group in groups):
            raise BgaLogError(f"competition in move {event['move_id']} needs two pairs")
        action = {"action": "competition", "groups": groups}
        pending = {"kind": "competition", "groups": groups, "offerer": actor}
    else:
        raise BgaLogError(f"unsupported offer action_number: {number}")
    return _action(event, actor, action), pending


def _response(event: dict, pending: dict | None) -> tuple[dict, None]:
    args = event["args"]
    chooser = str(args["player_id"])
    offerer = str(args.get("opponent_id"))
    if pending is None or pending["offerer"] != offerer:
        raise BgaLogError(f"response in move {event['move_id']} has no matching offer")
    chosen = card_types(args.get("gift_cards"))
    if pending["kind"] == "gift":
        if len(chosen) != 1 or chosen[0] not in pending["cards"]:
            raise BgaLogError(f"bad gift choice in move {event['move_id']}")
        choice = pending["cards"].index(chosen[0])
    else:
        target = sorted(chosen)
        matches = [
            index for index, group in enumerate(pending["groups"])
            if sorted(group) == target
        ]
        if not matches:
            raise BgaLogError(f"bad competition choice in move {event['move_id']}")
        choice = matches[0]
    step = {
        "kind": "response", "actor": chooser, "choice": choice, "chosen_cards": chosen,
        "move_id": event["move_id"], "time": event["time"],
    }
    return step, None


def _direct_gift(event: dict) -> list[dict]:
    args = event["args"]
    offerer = str(args["player_id"])
    chooser = str(args["opponent_id"])
    number = int(args.get("action_number", 0))
    chosen = card_types(args.get("opponent_cards"))
    placed = card_types(args.get("placed_cards"))
    if number == 3:
        if len(chosen) != 1 or len(placed) != 2:
            raise BgaLogError(f"directGift gift in move {event['move_id']} needs 1 and 2 cards")
        action = {"action": "gift", "cards": chosen + placed}
        result = chosen
    elif number == 4:
        if len(chosen) != 2 or len(placed) != 2:
            raise BgaLogError(f"directGift competition in move {event['move_id']} needs two pairs")
        action = {"action": "competition", "groups": [chosen, placed]}
        result = chosen
    else:
        raise BgaLogError(f"unsupported directGift action_number: {number}")
    response = {
        "kind": "response", "actor": chooser, "choice": 0, "chosen_cards": result,
        "move_id": event["move_id"], "time": event["time"],
    }
    return [_action(event, offerer, action), response]


def _round_events(events: list[dict], private: dict) -> list[dict]:
    semantic: list[dict] = []
    pending: dict | None = None
    reveal = None
    for event in events:
        kind = event["type"]
        args = event["args"]
        mid = event["move_id"]
        if kind == "offerCard":
            step, pending = _offer(event)
            semantic.append(step)
        elif kind == "selectGift":
            step, pending = _response(event, pending)
            semantic.append(step)
        elif kind == "directGift":
            semantic.extend(_direct_gift(event))
        elif kind == "drawCard":
            actor = str(args["player_id"])
            card = pop_private(private, "newCard", mid, actor)
            if len(card) != 1:
                raise BgaLogError(f"newCard in move {mid} needs one card")
            semantic.append({"kind": "draw", "actor": actor, "card": card[0],
                             "move_id": mid, "time": event["time"]})
        elif kind == "publicSecret":
            actor = str(args["player_id"])
            card = pop_private(private, "privateSecret", mid, actor)
            if len(card) != 1:
                raise BgaLogError(f"privateSecret in move {mid} needs one card")
            semantic.append(_action(event, actor, {"action": "secret", "card": card[0]}))
        elif kind == "publicDiscard":
            actor = str(args["player_id"])
            cards = pop_private(private, "privateDiscard", mid, actor)
            if len(cards) != 2:
                raise BgaLogError(f"privateDiscard in move {mid} needs two cards")
            semantic.append(_action(event, actor, {"action": "trade_off", "cards": cards}))
        elif kind == "openReserved":
            reveal = {"kind": "score", "favor_checks": [], "move_id": mid,
                      "time": event["time"]}
            semantic.append(reveal)
        elif kind == "favorCheck" and reveal is not None:
            reveal["favor_checks"].append({
                "geisha": (args.get("geisha") or {}).get("args", {}).get("geisha_name"),
                "new_winner": str(args["new_winner"]) if args.get("new_winner") else None,
            })
    return semantic


def _deal(players: list[dict], first_id: str, hands: dict[str, list[int]],
          semantic: list[dict]) -> dict:
    ids = [player["id"] for player in players]
    if first_id not in ids:
        raise BgaLogError(f"unknown first player: {first_id}")
    first = ids.index(first_id)
    second_id = ids[1 - first]
    first_hand = hands.get(first_id)
    second_hand = hands.get(second_id)
    if first_hand is None or second_hand is None:
        raise BgaLogError("missing newHand for round start")
    if len(first_hand) != 7 or len(second_hand) != 6:
        raise BgaLogError(
            f"round start hands must be 7 and 6 cards, got {len(first_hand)} and {len(second_hand)}"
        )
    draws = [event["card"] for event in semantic if event["kind"] == "draw"]
    if len(draws) != 7:
        raise BgaLogError(f"round must have 7 later draws, got {len(draws)}")
    pool = list(FULL_DECK)
    for card in first_hand + second_hand + draws:
        if card not in pool:
            raise BgaLogError(f"card type {card} exceeds deck counts")
        pool.remove(card)
    if len(pool) != 1:
        raise BgaLogError(f"round must leave one removed card, got {len(pool)}")
    start_draw = first_hand[-1]
    return {
        "first_player": first,
        "first_hand": sorted(first_hand[:-1]),
        "second_hand": sorted(second_hand),
        "start_draw": start_draw,
        "later_draws": draws,
        "removed": pool[0],
    }


def extract_game(payload: dict) -> dict:
    players, table, private, new_hands = index_packets(payload)
    starts = [index for index, event in enumerate(table) if event["type"] == "newRound"]
    if not starts:
        raise BgaLogError("BGA log has no newRound event")
    rounds = []
    for number, start in enumerate(starts, start=1):
        end = starts[number] if number < len(starts) else len(table)
        first_event = table[start]
        first_id = str(first_event["args"]["round_first_player"])
        move_id = first_event["move_id"]
        hands = {
            player["id"]: new_hands[(move_id, player["id"])]
            for player in players
            if (move_id, player["id"]) in new_hands
        }
        semantic = _round_events(table[start + 1:end], private)
        rounds.append({
            "number": number,
            "move_id": move_id,
            "time": first_event["time"],
            "deal": _deal(players, first_id, hands, semantic),
            "events": semantic,
        })
    return {"players": players, "rounds": rounds}
