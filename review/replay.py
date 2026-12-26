"""Replay extracted BGA rounds and build per-step snapshots."""
from __future__ import annotations

from hanamikoji.validation import IllegalMove

from .bga_index import BgaLogError
from .state import FixedDealGame, snapshot, winner_after


def _step(index: int, round_number: int, kind: str, event: dict | None,
          before: dict | None, after: dict, actor: str | None = None,
          extra: dict | None = None) -> dict:
    step = {
        "index": index,
        "round": round_number,
        "kind": kind,
        "actor": actor,
        "move_id": event.get("move_id") if event else None,
        "time": event.get("time") if event else None,
        "before": before,
        "after": after,
    }
    if extra:
        step.update(extra)
    return step


def replay_round(game_data: dict, round_data: dict, marks: list[int]) -> dict:
    players = game_data["players"]
    ids = [player["id"] for player in players]
    round_number = round_data["number"]
    game = FixedDealGame(round_data["deal"], marks, round_number - 1)
    steps: list[dict] = []
    first_id = ids[round_data["deal"]["first_player"]]
    steps.append(_step(
        1, round_number, "round_start", None, None,
        snapshot(game, players), actor=first_id,
    ))
    next_index = 2
    for event in round_data["events"]:
        kind = event["kind"]
        actor_id = event.get("actor")
        seat = ids.index(actor_id) if actor_id in ids else None
        try:
            if kind == "draw":
                before = snapshot(game, players)
                card = game.draw_pending_card()
                if card != event["card"]:
                    raise BgaLogError(
                        f"draw mismatch in move {event['move_id']}: "
                        f"log has {event['card']}, replayed {card}"
                    )
                after = snapshot(game, players)
                steps.append(_step(
                    next_index, round_number, "draw", event, before, after,
                    actor=actor_id, extra={"card": card},
                ))
            elif kind == "action":
                before = snapshot(game, players)
                game.apply_action(seat, event["action"])
                after = snapshot(game, players)
                steps.append(_step(
                    next_index, round_number, "action", event, before, after,
                    actor=actor_id, extra={"action": event["action"]},
                ))
            elif kind == "response":
                before = snapshot(game, players)
                game.apply_choice(seat, event["choice"])
                after = snapshot(game, players)
                steps.append(_step(
                    next_index, round_number, "response", event, before, after,
                    actor=actor_id, extra={
                        "choice": event["choice"], "chosen_cards": event["chosen_cards"],
                    },
                ))
            elif kind == "score":
                before = snapshot(game, players)
                qualified = game.reveal_and_score()
                after = snapshot(game, players, revealed=True)
                steps.append(_step(
                    next_index, round_number, "score", event, before, after,
                    actor=None, extra={
                        "revealed_secrets": list(before["truth"]["secrets"]),
                        "favor_checks": event.get("favor_checks", []),
                        "qualified_winner": qualified,
                    },
                ))
            else:
                raise BgaLogError(f"unknown semantic event: {kind}")
        except (IllegalMove, KeyError, IndexError, RuntimeError) as exc:
            raise BgaLogError(f"round {round_number}, step {next_index}: {exc}") from exc
        next_index += 1
    if game.waiting[0] != "scored":
        raise BgaLogError(f"round {round_number} did not finish with a reveal")
    score_event = next(
        (event.get("favor_checks", []) for event in round_data["events"]
         if event["kind"] == "score"), []
    )
    return {
        "number": round_number,
        "first_player": ids[round_data["deal"]["first_player"]],
        "removed": game.removed,
        "marks": list(game.marks),
        "steps": steps,
        "favor_checks": score_event,
    }


def build_log(game_data: dict) -> dict:
    marks = [-1] * 7
    steps: list[dict] = []
    rounds: list[dict] = []
    for round_data in game_data["rounds"]:
        result = replay_round(game_data, round_data, marks)
        for step in result["steps"]:
            step["index"] = len(steps) + 1
            steps.append(step)
        rounds.append({key: value for key, value in result.items() if key != "steps"})
        marks = result["marks"]
    last = steps[-1]["after"]["truth"] if steps else None
    return {
        "players": game_data["players"],
        "rounds": rounds,
        "steps": steps,
        "final": {
            "marks": marks,
            "score": last["score"] if last else [0, 0],
            "geishas": last["geishas"] if last else [0, 0],
            "winner": winner_after(marks),
        },
    }
