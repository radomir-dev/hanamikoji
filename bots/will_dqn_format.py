"""Feature encoding and action tables for WillDinauer/Hanamikoji-Game DQNAgent."""
from __future__ import annotations

from bots.will_agents import SIZES, _actions_for_move, _to_payload


def create_action_dict() -> tuple[dict, dict]:
    action_dict: dict = {}
    int_dict: dict = {}
    action = 0
    for i in range(7):
        action_dict[i] = action
        int_dict[action] = [i]
        action += 1
    for i in range(7):
        for j in range(i + 1, 7):
            action_dict[(i, j)] = action
            int_dict[action] = (i, j)
            action += 1
    for i in range(7):
        for j in range(i + 1, 7):
            for k in range(j + 1, 7):
                action_dict[(i, j, k)] = action
                int_dict[action] = (i, j, k)
                action += 1
    for i in range(7):
        for j in range(i, 7):
            for k in range(j + 1, 7):
                for m in range(k + 1, 7):
                    action_dict[(i, j, k, m)] = action
                    action_dict[(i, m, j, k)] = action + 1
                    action_dict[(i, k, j, m)] = action + 2
                    int_dict[action] = (i, j, k, m)
                    int_dict[action + 1] = (i, m, j, k)
                    int_dict[action + 2] = (i, k, j, m)
                    action += 3
    return action_dict, int_dict


ACTION_DICT, INT_DICT = create_action_dict()


def _unused_sizes(actions_used: list[str]) -> list[int]:
    used = {SIZES[name] for name in actions_used}
    return [size for size in (1, 2, 3, 4) if size not in used]


def _padded(values: list[int], size: int) -> list[int]:
    trimmed = values[:size]
    return trimmed + [0] * (size - len(trimmed))


def _pending_offered_count(history: list[dict]) -> int:
    if not history:
        return 0
    last = history[-1]
    if last["action"] not in ("gift", "competition") or last.get("choice") is not None:
        return 0
    if last["action"] == "gift":
        return len(last["cards"])
    return sum(len(group) for group in last["groups"])


def opponent_hand_size(state: dict) -> int:
    player = state["player"]
    opp = 1 - player
    opp_used = state["actions_used"][opp]
    accounted = (
        len(state["hand"])
        + (1 if state["secret"] is not None else 0)
        + len(state["discards"])
        + sum(state["public"][0])
        + sum(state["public"][1])
        + state["draw_pile_remaining"]
        + 1
        + (1 if "secret" in opp_used else 0)
        + (2 if "trade_off" in opp_used else 0)
        + _pending_offered_count(state["round_history"])
    )
    return 21 - accounted


def _own_discard(state: dict) -> list[int]:
    player = state["player"]
    for entry in reversed(state["round_history"]):
        if entry["seat"] == player and entry["action"] == "trade_off":
            return list(entry["cards"])
    return list(state["discards"]) if len(state["discards"]) == 2 else [-1, -1]


def feature_vector(state: dict) -> list[int]:
    player = state["player"]
    opp = 1 - player
    hand = _padded(state["hand"], 7)
    moves = _padded(_unused_sizes(state["actions_used"][player]), 4)
    facedown = state["secret"] if state["secret"] is not None else -1
    discard = _own_discard(state)
    own_side = list(state["public"][player])
    opp_side = list(state["public"][opp])
    favor = [
        1 if owner == player else -1 if owner == opp else 0
        for owner in state["geisha_owner"]
    ]
    opp_moves = _padded(_unused_sizes(state["actions_used"][opp]), 4)
    return (
        hand
        + moves
        + [facedown]
        + discard
        + own_side
        + opp_side
        + favor
        + opp_moves
        + [opponent_hand_size(state)]
    )


def candidate_actions(state: dict) -> list[tuple[tuple[int, ...], int]]:
    moves = _unused_sizes(state["actions_used"][state["player"]])
    candidates = []
    for move in moves:
        for action in _actions_for_move(len(state["hand"]), move):
            key = action[0] if len(action) == 1 else action
            candidates.append((action, ACTION_DICT[key]))
    return candidates


def action_payload(state: dict, action: tuple[int, ...]) -> dict:
    return _to_payload(state["hand"], action)
